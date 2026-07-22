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

/**
 * Distributes a non-negative integer to other integer values proportionally
 * according to a given factor distribution while respecting capacities of buckets.
 *
 * This distribution method keeps the ratios between free, uncapped buckets
 * according to the given factors. E.g. with factors [5, 7] the first bucket
 * will always be ~ 5/7th the size of the 2nd bucket - unless one of the buckets
 * hits a cap.
 * Ratios for buckets hitting caps/spilling will be unrelated to the given factors.
 *
 * Think of this function like water getting put into containers. Every container
 * gets a water inflow according to its factor. If a container overflows, the spilled
 * water will be fed back to be distributed to the remaining buckets given existing
 * flow ratios.
 *
 * Rounding errors will be apportioned using Hamilton's largest-remainder method.
 *
 * @param amount The non-negative integer amount to distribute.
 * @param buckets The weighted buckets and their non-negative integer capacities.
 * @returns Each bucket's allocation and any amount that exceeded the combined
 * capacities of the eligible buckets.
 * @throws If no buckets are supplied, `amount` is not a non-negative safe
 * integer, or a bucket has an invalid factor or capacity.
 *
 * @example Redistribute an amount after one bucket reaches its capacity.
 * ```ts
 * distributeIntegerCapped(10, [
 *     new DistributionBucket(1, 2),
 *     new DistributionBucket(1, 10),
 * ]);
 * // { undistributedAmount: 0, distribution: [2, 8] }
 * ```
 *
 * @example Return the amount exceeding the combined bucket capacity.
 * ```ts
 * distributeIntegerCapped(10, [
 *     new DistributionBucket(1, 2),
 *     new DistributionBucket(1, 3),
 * ]);
 * // { undistributedAmount: 5, distribution: [2, 3] }
 * ```
 *
 * @example Leave buckets with a zero factor unallocated.
 * ```ts
 * distributeIntegerCapped(6, [
 *     new DistributionBucket(0, 10),
 *     new DistributionBucket(1, 10),
 * ]);
 * // { undistributedAmount: 0, distribution: [0, 6] }
 * ```
 */
export function distributeIntegerCapped(amount: number, buckets: DistributionBucket[])
{
    if (!buckets.length) throw new Error("No buckets supplied.");
    if (!Number.isSafeInteger(amount) || amount < 0) throw new Error("Expected non-negative integer.");

    let sumOfBucketFactors = 0;
    const activeBucketIndices: number[] = [];

    for (const [index, bucket] of buckets.entries())
    {
        if (bucket.factor < 0 || !Number.isFinite(bucket.factor)) throw new Error("Factor not supported.");
        if (!Number.isSafeInteger(bucket.capacity) || bucket.capacity < 0) throw new Error("Capacity not supported.");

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
