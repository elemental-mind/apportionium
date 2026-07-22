/**
 * Distributes a non-negative integer to other integer values proportionally
 * according to a given factor distribution.
 *
 * Each factor represents a bucket's relative share and does not need to be
 * normalized. The function first assigns the floor of every bucket's ideal
 * share, then assigns the remaining units to the buckets with the largest
 * fractional remainders. Ties are resolved in input order.
 *
 * For valid inputs, the returned array has the same length as `factors`,
 * contains only non-negative integers, and sums to `amount`.
 *
 * Distribution uses Hamilton's largest-remainder method.
 *
 * @param amount The non-negative integer amount to distribute.
 * @param factors Non-negative relative weights for the receiving buckets.
 * @returns The integer amount assigned to each factor, in the same order.
 * @throws If no factors are supplied, `amount` is negative, a factor is
 * negative, or every factor is zero.
 *
 * @example
 * ```ts
 * const distribution = distributeInteger(12, [5, 3, 2]);
 *
 * console.log(distribution); // [6, 4, 2]
 * ```
 */
export function distributeInteger(amount: number, factors: number[]): number[]
{
    if (!factors.length) throw new Error("No factors supplied.");
    if (!Number.isSafeInteger(amount) || amount < 0) throw new Error("Expected non-negative integer.");

    let total = 0;
    for (const factor of factors)
    {
        if (factor < 0 || !Number.isFinite(factor)) throw new Error("Factor not supported.");

        total += factor;
    }

    if (total === 0) throw new Error("All factors 0, value can not be distributed.");

    const distribution: number[] = [];
    const roundingErrors: number[] = [];
    const indices: number[] = [];

    let remainingToDistribute = amount;
    for (let index = 0; index < factors.length; index++)
    {
        const idealAttribution = factors[index] * amount / total;
        const actualAttribution = Math.floor(idealAttribution);

        distribution.push(actualAttribution);
        roundingErrors.push(idealAttribution - actualAttribution);
        indices.push(index);

        remainingToDistribute -= actualAttribution;
    }

    // We sort by remainder size - but only in index space
    indices.sort((leftIndex, rightIndex) => roundingErrors[rightIndex] - roundingErrors[leftIndex]);

    // We might have an integer amount left to be distributed.
    // The candidates with the biggest errors each get one added until the remainder is exhausted.
    for (let index = 0; index < remainingToDistribute; index++)
        distribution[indices[index]]++;

    return distribution;
}
