import { strict as assert } from "node:assert";

import { distributeIntegerCapped, DistributionBucket } from "./cappedDistribution.ts";

export class CappedIntegerDistributionTests
{
    keepsRatiosBetweenUncappedBuckets()
    {
        // None of the capacities constrain the allocation, so factors 1:2:3
        // remain the exact distribution ratio 3:6:9.
        assert.deepEqual(
            distributeIntegerCapped(18, [
                new DistributionBucket(1, 100),
                new DistributionBucket(2, 100),
                new DistributionBucket(3, 100),
            ]),
            { undistributedAmount: 0, distribution: [3, 6, 9] },
        );
    }

    keepsRatiosBetweenUnspilledBucketsAfterAnotherBucketSpills()
    {
        // The first bucket's ideal share would exceed its capacity of 2. Its
        // spill leaves 18 units, which the other factors split 2:4, or 6:12.
        assert.deepEqual(
            distributeIntegerCapped(20, [
                new DistributionBucket(1, 2),
                new DistributionBucket(2, 100),
                new DistributionBucket(4, 100),
            ]),
            { undistributedAmount: 0, distribution: [2, 6, 12] },
        );
    }

    respectsBucketCapacities()
    {
        assert.deepEqual(
            distributeIntegerCapped(10, [
                new DistributionBucket(1, 2),
                new DistributionBucket(1, 10),
            ]),
            { undistributedAmount: 0, distribution: [2, 8] },
        );
    }

    returnsAnAmountThatExceedsTheCombinedCapacity()
    {
        assert.deepEqual(
            distributeIntegerCapped(10, [
                new DistributionBucket(1, 2),
                new DistributionBucket(1, 3),
            ]),
            { undistributedAmount: 5, distribution: [2, 3] },
        );
    }

    rejectsAnEmptyBucketList()
    {
        assert.throws(
            () => distributeIntegerCapped(1, []),
            { message: "No buckets supplied." },
        );
    }

    rejectsInvalidAmounts()
    {
        for (const amount of [-1, 1.5, Number.POSITIVE_INFINITY, Number.NaN, Number.MAX_SAFE_INTEGER + 1])
        {
            assert.throws(
                () => distributeIntegerCapped(amount, [new DistributionBucket(1, 1)]),
                { message: "Expected non-negative integer." },
            );
        }
    }

    rejectsUnsupportedFactors()
    {
        for (const factor of [-1, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN])
        {
            assert.throws(
                () => distributeIntegerCapped(1, [new DistributionBucket(factor, 1)]),
                { message: "Factor not supported." },
            );
        }
    }

    rejectsUnsupportedCapacities()
    {
        for (const capacity of [-1, 1.5, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN, Number.MAX_SAFE_INTEGER + 1])
        {
            assert.throws(
                () => distributeIntegerCapped(1, [new DistributionBucket(1, capacity)]),
                { message: "Capacity not supported." },
            );
        }
    }

    validatesInactiveBuckets()
    {
        assert.throws(
            () => distributeIntegerCapped(1, [new DistributionBucket(Number.NaN, 0)]),
            { message: "Factor not supported." },
        );
    }
}
