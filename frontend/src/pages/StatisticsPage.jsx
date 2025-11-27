import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import Statistics from '../components/Statistics';
import axios from '../api/axios';
import { FiArrowLeft } from 'react-icons/fi';

const StatisticsPage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [analyticsData, setAnalyticsData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchAnalytics();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const fetchAnalytics = async () => {
        setLoading(true);
        try {
            const res = await axios.get('/api/dashboard/analytics');
            setAnalyticsData(res.data);
        } catch (error) {
            console.error('Error fetching analytics:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <Loader />;

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-100 via-emerald-50 to-rose-50 py-8 px-4">
            <div className="max-w-7xl mx-auto">
                {/* Back Button */}
                <button
                    onClick={() => navigate('/profile')}
                    className="flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6 transition-colors font-semibold"
                >
                    <FiArrowLeft /> Back to Profile
                </button>

                {/* Statistics Component */}
                {analyticsData ? (
                    <Statistics
                        stats={analyticsData.stats}
                        posts={analyticsData.posts}
                        topPosts={analyticsData.topPosts}
                        viewsChartData={analyticsData.viewsChartData}
                    />
                ) : (
                    <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                        <h3 className="text-2xl font-bold text-gray-900 mb-4">Unable to Load Analytics</h3>
                        <p className="text-gray-600 mb-6">
                            We couldn't load your analytics data. Please try again later.
                        </p>
                        <button
                            onClick={fetchAnalytics}
                            className="px-6 py-3 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600 transition-colors"
                        >
                            Retry
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default StatisticsPage;
