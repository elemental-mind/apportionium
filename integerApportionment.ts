class FactoredDistribution
{
    /**
     * Hamilton Apportionment
     */
    private distributeInteger(amount: number, factors: number[]): number[]
    {
        let total = 0;
        for (const factor of factors) total += factor;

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

        // We sort by remainder size - but only keep track of indices
        indices.sort((leftIndex, rightIndex) => roundingErrors[rightIndex] - roundingErrors[leftIndex]);

        // We might have an integer amount left to be distributed.
        // The candidates with the biggest errors each get one added until the remainder is exhausted.
        for (let index = 0; index < remainingToDistribute; index++)
            distribution[indices[index]]++;

        return distribution;
    }

    private distributeIntegerCapped(amount: number, factors: number[], capacities: number[]): number[]
    {
        const buckets: number[] = [];
        const bucketsWithCapacity = new Set<number>();

        for (let i = 0; i < factors.length; i++)
        {
            if (factors[i] < 0 || capacities[i] < 0)
                throw new Error("Negative factors or capacities not supported");

            buckets.push(0);
            if (capacities[i] > 0) bucketsWithCapacity.add(i);
        }

        // Allocate by flex factor. Whenever a range reaches its capacity, its
        // excess share is redistributed in the next round.
        while (amount && bucketsWithCapacity.size)
        {
            const distributedAmount = this.distributeInteger(amount, factors);

            amount = 0;

            for (const bucketIndex of bucketsWithCapacity)
            {
                const bucketValueAfterDistribution = buckets[bucketIndex] + distributedAmount[bucketIndex];
                const bucketCapacity = capacities[bucketIndex];

                if (bucketValueAfterDistribution >= bucketCapacity)
                {
                    buckets[bucketIndex] = bucketCapacity;
                    bucketsWithCapacity.delete(bucketIndex);
                    factors[bucketIndex] = 0;
                    
                    amount += bucketValueAfterDistribution - bucketCapacity;
                }
                else
                    buckets[bucketIndex] = bucketValueAfterDistribution;
            }
        }

        return buckets;
    }
}
