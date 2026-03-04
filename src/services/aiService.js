export const aiService = {
    /**
     * Analyzes historical sales data to forecast future revenue.
     * Uses a simple linear regression model.
     * 
     * @param {Array} sales - Array of past sales objects from Supabase
     * @param {number} days - Number of days to forecast into the future
     * @returns {Array} - Array of predicted chart data objects { name, predictedSales }
     */
    forecastRevenue: (sales, days = 14) => {
        if (!sales || sales.length === 0) return [];

        // 1. Group sales by date
        const dailyTotals = {};
        sales.forEach(sale => {
            if (sale.created_at) {
                const dateStr = new Date(sale.created_at).toISOString().split('T')[0];
                dailyTotals[dateStr] = (dailyTotals[dateStr] || 0) + (sale.total_amount || 0);
            }
        });

        // 2. Sort dates chronologically
        const sortedDates = Object.keys(dailyTotals).sort();

        // If we don't have enough distinct days, just return an average flatline
        if (sortedDates.length < 2) {
            const fallbackVal = sortedDates.length === 1 ? dailyTotals[sortedDates[0]] : 0;
            const fallbackPredictions = [];
            const today = new Date();
            for (let i = 1; i <= days; i++) {
                const futureDate = new Date(today);
                futureDate.setDate(today.getDate() + i);
                fallbackPredictions.push({
                    name: futureDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
                    predictedSales: fallbackVal
                });
            }
            return fallbackPredictions;
        }

        // 3. Prepare data for Linear Regression
        // Let x = day index (0, 1, 2...)
        // Let y = total sales for that day
        let sumX = 0;
        let sumY = 0;
        let sumXY = 0;
        let sumXX = 0;
        const n = sortedDates.length;

        sortedDates.forEach((date, index) => {
            const y = dailyTotals[date];
            sumX += index;
            sumY += y;
            sumXY += (index * y);
            sumXX += (index * index);
        });

        // 4. Calculate Regression Coefficients (Slope 'm' and Intercept 'b')
        // m = (n * Σ(xy) - Σx * Σy) / (n * Σ(xx) - (Σx)^2)
        const denominator = (n * sumXX) - (sumX * sumX);
        let m = 0;
        let b = sumY / n; // fallback to average if denominator is 0

        if (denominator !== 0) {
            m = ((n * sumXY) - (sumX * sumY)) / denominator;
            b = (sumY - (m * sumX)) / n;
        }

        // 5. Generate Predictions for the next X days
        const predictions = [];
        const lastDate = new Date(sortedDates[sortedDates.length - 1]);

        for (let i = 1; i <= days; i++) {
            const futureX = n - 1 + i; // Continue the x index
            let predictedY = (m * futureX) + b;

            // Prevent negative sales predictions
            if (predictedY < 0) predictedY = 0;

            const futureDate = new Date(lastDate);
            futureDate.setDate(lastDate.getDate() + i);

            predictions.push({
                name: futureDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
                predictedSales: Math.round(predictedY)
            });
        }

        return predictions;
    }
};
