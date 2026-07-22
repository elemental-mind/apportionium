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

/**
 * Distributes an integer amount proportionally while respecting bucket capacities.
 *
 * Buckets are capped in order of their capacity-to-factor ratio. The remaining
 * amount is then apportioned once using Hamilton's largest-remainder method.
 */
export function distributeIntegerCapped(amount: number, buckets: DistributionBucket[])
{
    let sumOfBucketFactors = 0;
    const activeBucketIndices: number[] = [];

    for (const [index, bucket] of buckets.entries())
    {
        if (bucket.factor === 0 || bucket.capacity === 0) continue;

        sumOfBucketFactors += bucket.factor;
        activeBucketIndices.push(index);
    }

    const distribution = new Array<number>(buckets.length).fill(0);
    if (activeBucketIndices.length === 0 || amount === 0) return { undistributedAmount: amount, distribution };

    let hamiltonDistributedAmount = 0;
    const roundingErrors = new Map<number, number>();

    //We sort by ratio as the buckets with the highest ratio fill up and spill first.
    for (const index of activeBucketIndices.sort((left, right) => buckets[right].factorCapacityRatio! - buckets[left].factorCapacityRatio!))
    {
        const bucket = buckets[index];
        const idealAttribution = bucket.factor * amount / sumOfBucketFactors;

        if (idealAttribution >= bucket.capacity)
        {
            //We have a spill and need to adjust the amount
            //We do not update the hamiltonDistributedAmount as that amount is only relevant for uncapped distribution
            amount -= bucket.capacity;
            sumOfBucketFactors -= bucket.factor;
            distribution[index] = bucket.capacity;
        }
        else
        {
            //Because we sorted by bucket ratio, once a spill does not happen anymore it will never happen anymore for the rest of the loop run. 
            //We thus can proceed normally distributing like in a normal hamilton distribution. 
            const actualAttribution = Math.floor(idealAttribution);
            distribution[index] = actualAttribution;
            roundingErrors.set(index, idealAttribution - actualAttribution);
            //As we distributed under Hamilton regime, we update the distribution amount;
            hamiltonDistributedAmount += actualAttribution;
        }
    }

    let undistributedAmount = amount - hamiltonDistributedAmount;

    // if we have entries in the rounding error map we at least have one value distributed without hitting a cap. 

    if (roundingErrors.size && undistributedAmount)
    {
        const errorSortedIndices = [...roundingErrors.keys()].sort((left, right) => (roundingErrors.get(right)! - roundingErrors.get(left)!) || (left - right));

        // Because we have not hit a cap in all buckets pointed to by errorSortedIndices can infer the _total_ amount fits into all the buckets.
        // We can also guarantee that the undistributed amount is smaller or equal to the amount of buckets that we can still distribute to.
        // This allows us to distribute +1 to every bucket until we reach the undistributed amount.
        for (let index = 0; index < undistributedAmount; index++)
            distribution[errorSortedIndices[index]]++;
        undistributedAmount = 0;
    }

    return { undistributedAmount, distribution };
}

export class DistributionBucket
{
    factor: number;
    capacity: number;

    get factorCapacityRatio()
    {
        if (this.capacity === 0)
            return undefined;

        return this.factor / this.capacity;
    }

    constructor(factor: number, capacity: number)
    {
        this.factor = factor;
        this.capacity = capacity;
    }
}
