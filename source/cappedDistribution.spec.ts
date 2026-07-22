import { strict as assert } from "node:assert";

import { distributeIntegerCapped } from "./cappedDistribution.ts";

export class CappedIntegerDistributionTests
{
    keepsRatiosBetweenUncappedBuckets()
    {
        // None of the capacities constrain the allocation, so factors 1:2:3
        // remain the exact distribution ratio 3:6:9.
        assert.deepEqual(
            distributeIntegerCapped(18, [1, 2, 3], [100, 100, 100]),
            { undistributedAmount: 0, distribution: [3, 6, 9] },
        );
    }

    keepsRatiosBetweenUnspilledBucketsAfterAnotherBucketSpills()
    {
        // The first bucket's ideal share would exceed its capacity of 2. Its
        // spill leaves 18 units, which the other factors split 2:4, or 6:12.
        assert.deepEqual(
            distributeIntegerCapped(20, [1, 2, 4], [2, 100, 100]),
            { undistributedAmount: 0, distribution: [2, 6, 12] },
        );
    }

    respectsBucketCapacities()
    {
        assert.deepEqual(
            distributeIntegerCapped(10, [1, 1], [2, 10]),
            { undistributedAmount: 0, distribution: [2, 8] },
        );
    }

    supportsInfinityAsAnUncappedCapacity()
    {
        assert.deepEqual(
            distributeIntegerCapped(20, [1, 2, 4], [2, Infinity, Infinity]),
            { undistributedAmount: 0, distribution: [2, 6, 12] },
        );
    }

    returnsAnAmountThatExceedsTheCombinedCapacity()
    {
        assert.deepEqual(
            distributeIntegerCapped(10, [1, 1], [2, 3]),
            { undistributedAmount: 5, distribution: [2, 3] },
        );
    }

    rejectsAnEmptyFactorList()
    {
        assert.throws(
            () => distributeIntegerCapped(1, [], []),
            { message: "No factors supplied." },
        );
    }

    rejectsMismatchedFactorAndCapLists()
    {
        assert.throws(
            () => distributeIntegerCapped(1, [1, 2], [1]),
            { message: "Factors and caps must have the same length." },
        );
    }

    rejectsInvalidAmounts()
    {
        for (const amount of [-1, 1.5, Number.POSITIVE_INFINITY, Number.NaN, Number.MAX_SAFE_INTEGER + 1])
        {
            assert.throws(
                () => distributeIntegerCapped(amount, [1], [1]),
                { message: "Expected non-negative integer." },
            );
        }
    }

    rejectsUnsupportedFactors()
    {
        for (const factor of [-1, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN])
        {
            assert.throws(
                () => distributeIntegerCapped(1, [factor], [1]),
                { message: "Factor not supported." },
            );
        }
    }

    rejectsUnsupportedCaps()
    {
        for (const cap of [-1, 1.5, -Infinity, Number.NaN, Number.MAX_SAFE_INTEGER + 1])
        {
            assert.throws(
                () => distributeIntegerCapped(1, [1], [cap]),
                { message: "Cap not supported." },
            );
        }
    }

    validatesInactiveBuckets()
    {
        assert.throws(
            () => distributeIntegerCapped(1, [Number.NaN], [0]),
            { message: "Factor not supported." },
        );
    }
}
