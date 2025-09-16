/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';

interface ChartDataItem {
    label: string;
    value: number;
    color: string;
}

interface BarChartProps {
    data: ChartDataItem[];
    title: string;
}

const BarChart: React.FC<BarChartProps> = ({ data, title }) => {
    const maxValue = Math.max(...data.map(item => item.value), 0);

    return (
        <div className="p-6 bg-white rounded-lg shadow-md">
            <h3 className="text-lg font-semibold text-gray-700 mb-4">{title}</h3>
            {data.length === 0 ? (
                 <p className="text-center py-8 text-gray-500">Aucune donnée à afficher pour ce graphique.</p>
            ): (
                <div className="space-y-4">
                    {data.map(item => (
                        <div key={item.label} className="grid grid-cols-3 gap-2 items-center">
                            <span className="text-sm text-gray-600 truncate pr-2 text-right">{item.label}</span>
                            <div className="col-span-2 flex items-center">
                                <div className="flex-grow bg-gray-200 rounded-full h-5">
                                    <div
                                        className="rounded-full h-5 flex items-center justify-end px-2 text-white text-xs font-bold"
                                        style={{
                                            width: `${maxValue > 0 ? (item.value / maxValue) * 100 : 0}%`,
                                            backgroundColor: item.color,
                                            minWidth: '25px'
                                        }}
                                    >
                                     {item.value}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default BarChart;
