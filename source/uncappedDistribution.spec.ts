import { strict as assert } from "node:assert";

import { distributeInteger } from "./uncappedDistribution.ts";

export class DistributeIntegerTests
{
    distributesAnAmountProportionally()
    {
        assert.deepEqual(distributeInteger(12, [5, 3, 2]), [6, 4, 2]);
    }

    assignsRemainingUnitsByLargestRemainder()
    {
        // The ideal shares are 1.67, 3.33, and 5. After flooring, the final
        // unit goes to the first bucket because it has the largest remainder.
        assert.deepEqual(distributeInteger(10, [1, 2, 3]), [2, 3, 5]);
    }

    resolvesEqualRemaindersInInputOrder()
    {
        // Each bucket has an ideal share of 2/3. Since all remainders are
        // equal, the two available units are awarded from left to right.
        assert.deepEqual(distributeInteger(2, [1, 1, 1]), [1, 1, 0]);
    }

    supportsFractionalAndZeroFactors()
    {
        // A zero factor receives nothing; the other factors have a 1:2 ratio,
        // producing ideal shares of 2.33 and 4.67 before Hamilton rounding.
        assert.deepEqual(distributeInteger(7, [0, 0.5, 1]), [0, 2, 5]);
    }

    returnsOneEntryPerFactorWhenTheAmountIsZero()
    {
        assert.deepEqual(distributeInteger(0, [1, 2, 3]), [0, 0, 0]);
    }

    rejectsAnEmptyFactorList()
    {
        assert.throws(
            () => distributeInteger(1, []),
            { message: "No factors supplied." },
        );
    }

    rejectsInvalidAmounts()
    {
        for (const amount of [-1, 1.5, Number.POSITIVE_INFINITY, Number.NaN, Number.MAX_SAFE_INTEGER + 1])
        {
            assert.throws(
                () => distributeInteger(amount, [1]),
                { message: "Expected non-negative integer." },
            );
        }
    }

    rejectsUnsupportedFactors()
    {
        for (const factor of [-1, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN])
        {
            assert.throws(
                () => distributeInteger(1, [1, factor]),
                { message: "Factor not supported." },
            );
        }
    }

    rejectsAnAllZeroFactorList()
    {
        assert.throws(
            () => distributeInteger(1, [0, 0, 0]),
            { message: "All factors 0, value can not be distributed." },
        );
    }
}
