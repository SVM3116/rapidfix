/**
 * Unit Test Suite: Trust Score Service Rating Validation & Processing Pipeline
 * Focus: Service Request validation, ownership authorization, star rating boundaries (1-5),
 * duplicate rating protection, and tip calculation.
 * Architecture Note: Uses isolated Mongoose mock implementations to test business logic
 * without requiring a live MongoDB connection.
 */

const mongoose = require('mongoose');
const { processJobRating } = require('../services/trustScoreService');
const ServiceRequest = require('../models/ServiceRequest');
const TrustScore = require('../models/TrustScore');
const User = require('../models/User');

jest.mock('../models/ServiceRequest');
jest.mock('../models/TrustScore');
jest.mock('../models/Mechanic');
jest.mock('../models/User');

describe('TrustScoreService - Job Rating Validation & Processing Pipeline', () => {
  const validServiceRequestId = new mongoose.Types.ObjectId().toString();
  const validUserId = new mongoose.Types.ObjectId().toString();
  const validMechanicId = new mongoose.Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Service Request Identifier & Existence Guards', () => {
    test('rejects malformed or invalid Service Request ObjectId format', async () => {
      await expect(
        processJobRating({
          serviceRequestId: 'invalid_mongo_id_format',
          userId: validUserId,
          ratings: { overallRating: 5 },
        })
      ).rejects.toThrow('Invalid Service Request ID format.');
    });

    test('rejects when service request is not found in database', async () => {
      ServiceRequest.findById.mockResolvedValue(null);

      await expect(
        processJobRating({
          serviceRequestId: validServiceRequestId,
          userId: validUserId,
          ratings: { overallRating: 5 },
        })
      ).rejects.toThrow('Service request not found.');
    });

    test('rejects rating submission if job status is not "completed"', async () => {
      ServiceRequest.findById.mockResolvedValue({
        _id: validServiceRequestId,
        status: 'in_progress',
        userId: validUserId,
        mechanicId: validMechanicId,
      });

      await expect(
        processJobRating({
          serviceRequestId: validServiceRequestId,
          userId: validUserId,
          ratings: { overallRating: 5 },
        })
      ).rejects.toThrow("Cannot rate job in 'in_progress' status. Job must be 'completed' first.");
    });

    test('rejects if no mechanic is assigned to the service request', async () => {
      ServiceRequest.findById.mockResolvedValue({
        _id: validServiceRequestId,
        status: 'completed',
        userId: validUserId,
        mechanicId: null,
      });

      await expect(
        processJobRating({
          serviceRequestId: validServiceRequestId,
          userId: validUserId,
          ratings: { overallRating: 5 },
        })
      ).rejects.toThrow('No mechanic is assigned to this service request.');
    });
  });

  describe('Authorization & Duplicate Rating Guards', () => {
    test('rejects rating submission if submitted by someone other than the booking owner', async () => {
      const differentUserId = new mongoose.Types.ObjectId().toString();

      ServiceRequest.findById.mockResolvedValue({
        _id: validServiceRequestId,
        status: 'completed',
        userId: validUserId,
        mechanicId: validMechanicId,
      });

      await expect(
        processJobRating({
          serviceRequestId: validServiceRequestId,
          userId: differentUserId,
          ratings: { overallRating: 5 },
        })
      ).rejects.toThrow('Unauthorized. Only the vehicle owner who requested the service can submit a rating.');
    });

    test('rejects duplicate rating submission for an already-rated job', async () => {
      ServiceRequest.findById.mockResolvedValue({
        _id: validServiceRequestId,
        status: 'completed',
        userId: validUserId,
        mechanicId: validMechanicId,
        userRating: {
          ratedAt: new Date(),
        },
      });

      await expect(
        processJobRating({
          serviceRequestId: validServiceRequestId,
          userId: validUserId,
          ratings: { overallRating: 5 },
        })
      ).rejects.toThrow('This service request has already been rated.');
    });
  });

  describe('Rating Scale & Boundary Validation (1 to 5 Stars)', () => {
    let mockServiceRequest;

    beforeEach(() => {
      mockServiceRequest = {
        _id: validServiceRequestId,
        status: 'completed',
        userId: validUserId,
        mechanicId: validMechanicId,
        requestedAt: new Date('2026-10-30T10:00:00Z'),
        acceptedAt: new Date('2026-10-30T10:02:00Z'),
        arrivedAt: new Date('2026-10-30T10:14:00Z'),
        userRating: null,
        fare: {
          finalFare: 500,
          paymentMethod: 'online',
          fareBreakdown: { tip: 0, netMechanicPayout: 400 },
        },
        save: jest.fn().mockResolvedValue(true),
      };

      ServiceRequest.findById.mockResolvedValue(mockServiceRequest);
      TrustScore.recalculateForMechanic = jest.fn().mockResolvedValue({
        overallTrustScore: 4.8,
        trustLevel: 'Silver',
        totalJobsCompleted: 52,
      });
      User.findByIdAndUpdate = jest.fn().mockResolvedValue({});
    });

    test('rejects when overall rating is missing or falsy', async () => {
      await expect(
        processJobRating({
          serviceRequestId: validServiceRequestId,
          userId: validUserId,
          ratings: {},
        })
      ).rejects.toThrow('Overall rating is required and must be an integer between 1 and 5.');
    });

    test('rejects when overall rating is less than 1', async () => {
      await expect(
        processJobRating({
          serviceRequestId: validServiceRequestId,
          userId: validUserId,
          ratings: { overallRating: 0 },
        })
      ).rejects.toThrow('Overall rating is required and must be an integer between 1 and 5.');
    });

    test('rejects when overall rating is greater than 5', async () => {
      await expect(
        processJobRating({
          serviceRequestId: validServiceRequestId,
          userId: validUserId,
          ratings: { overallRating: 6 },
        })
      ).rejects.toThrow('Overall rating is required and must be an integer between 1 and 5.');
    });

    test('rejects when sub-ratings are strictly outside the 1 to 5 scale (> 5 or negative)', async () => {
      await expect(
        processJobRating({
          serviceRequestId: validServiceRequestId,
          userId: validUserId,
          ratings: {
            overallRating: 4,
            workQuality: 6, // > 5
          },
        })
      ).rejects.toThrow('Sub-ratings (punctuality, professionalism, workQuality, fairPricing) must be between 1 and 5.');

      await expect(
        processJobRating({
          serviceRequestId: validServiceRequestId,
          userId: validUserId,
          ratings: {
            overallRating: 4,
            fairPricing: -1, // Negative
          },
        })
      ).rejects.toThrow('Sub-ratings (punctuality, professionalism, workQuality, fairPricing) must be between 1 and 5.');
    });

    test('falls back sub-ratings to overall rating when sub-ratings are omitted or falsy', async () => {
      const mockCreatedRecord = {
        _id: new mongoose.Types.ObjectId(),
        serviceRequestId: validServiceRequestId,
        mechanicId: validMechanicId,
        userId: validUserId,
        overallRating: 4,
        workQuality: 4,
        punctuality: 4,
        professionalism: 4,
        fairPricing: 4,
      };

      TrustScore.create.mockResolvedValue(mockCreatedRecord);

      const result = await processJobRating({
        serviceRequestId: validServiceRequestId,
        userId: validUserId,
        ratings: {
          overallRating: 4,
          // sub-ratings omitted; should fallback to 4
        },
      });

      expect(result.trustScoreDoc).toBeDefined();
      expect(TrustScore.create).toHaveBeenCalledWith(
        expect.objectContaining({
          overallRating: 4,
          workQuality: 4,
          punctuality: 4,
          professionalism: 4,
          fairPricing: 4,
        })
      );
    });

    test('rejects when review text exceeds maximum 500 characters', async () => {
      const overlyLongReview = 'A'.repeat(501);

      await expect(
        processJobRating({
          serviceRequestId: validServiceRequestId,
          userId: validUserId,
          ratings: {
            overallRating: 5,
            review: overlyLongReview,
          },
        })
      ).rejects.toThrow('Review text must not exceed 500 characters.');
    });

    test('successfully processes valid rating and populates audit document', async () => {
      const mockRecord = {
        _id: new mongoose.Types.ObjectId(),
        serviceRequestId: validServiceRequestId,
        mechanicId: validMechanicId,
        userId: validUserId,
        overallRating: 5,
        workQuality: 5,
        punctuality: 5,
        professionalism: 5,
        fairPricing: 4,
        review: 'Excellent service and quick repair!',
      };

      TrustScore.create.mockResolvedValue(mockRecord);

      const result = await processJobRating({
        serviceRequestId: validServiceRequestId,
        userId: validUserId,
        ratings: {
          overallRating: 5,
          workQuality: 5,
          punctuality: 5,
          professionalism: 5,
          fairPricing: 4,
          review: 'Excellent service and quick repair!',
        },
      });

      expect(result).toBeDefined();
      expect(result.trustScoreDoc.review).toBe('Excellent service and quick repair!');
      expect(TrustScore.recalculateForMechanic).toHaveBeenCalledWith(validMechanicId);
      expect(mockServiceRequest.save).toHaveBeenCalled();
    });

    test('accurately calculates customer tip pass-through and emits real-time socket event when io is provided', async () => {
      const mockRecord = {
        _id: new mongoose.Types.ObjectId(),
        serviceRequestId: validServiceRequestId,
        mechanicId: validMechanicId,
        userId: validUserId,
        overallRating: 5,
      };

      TrustScore.create.mockResolvedValue(mockRecord);

      const mockIo = {
        to: jest.fn().mockReturnThis(),
        emit: jest.fn(),
      };

      const result = await processJobRating({
        serviceRequestId: validServiceRequestId,
        userId: validUserId,
        ratings: { overallRating: 5, tip: 150 },
        io: mockIo,
      });

      expect(result).toBeDefined();
      expect(mockServiceRequest.fare.fareBreakdown.tip).toBe(150);
      expect(mockServiceRequest.fare.finalFare).toBe(650); // 500 + 150
      expect(mockServiceRequest.fare.fareBreakdown.netMechanicPayout).toBe(550); // 400 + 150
      expect(mockIo.to).toHaveBeenCalledWith(`mechanic_${validMechanicId}`);
      expect(mockIo.emit).toHaveBeenCalledWith(
        'trust_score_updated',
        expect.objectContaining({
          mechanicId: validMechanicId,
          newRating: 5,
          tip: 150,
        })
      );
    });
  });

});
