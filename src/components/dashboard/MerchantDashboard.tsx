import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { 
  Building2, 
  ExternalLink, 
  RefreshCw, 
  MessageSquare, 
  AlertCircle, 
  CheckCircle2, 
  Clock,
  Plus,
  ArrowRight,
  Info,
  ChevronRight,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Minus,
  Tag
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';

interface Feedback {
  id: string;
  merchant_id: string;
  text_content: string;
  translation?: string;
  sentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE' | string;
  urgency_score: number;
  category?: string;
  created_at: string;
}

interface BusinessProfile {
  id: string;
  business_name: string;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'INCOMPLETE';
  tin_number: string;
  license_url: string;
  rejection_reason?: string | null;
  created_at: string;
  feedbacks?: Feedback[];
}

const MerchantDashboard = () => {
  const [businesses, setBusinesses] = useState<BusinessProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const authUser = localStorage.getItem('seme_user');
    if (!authUser) {
      navigate('/merchant/login');
      return;
    }
    const parsedUser = JSON.parse(authUser);
    setUser(parsedUser);
    fetchDashboardData(parsedUser.id);
  }, [navigate]);

  const fetchDashboardData = async (userId: string) => {
    setIsLoading(true);
    try {
      // 1. Fetch businesses
      const { data: bizData, error: bizError } = await supabase
        .from('merchant_profiles')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (bizError) throw bizError;

      const businessesWithFeedback = [...(bizData || [])];

      // 2. Fetch feedback for all businesses
      if (bizData && bizData.length > 0) {
        const businessIds = bizData.map(b => b.id);
        const { data: feedbackData, error: feedbackError } = await supabase
          .from('feedback')
          .select('*')
          .in('merchant_id', businessIds)
          .order('created_at', { ascending: false });

        if (!feedbackError && feedbackData) {
          // Map feedback to businesses
          for (let biz of businessesWithFeedback) {
            biz.feedbacks = feedbackData.filter(f => f.merchant_id === biz.id);
          }
        }
      }

      setBusinesses(businessesWithFeedback);
    } catch (err: any) {
      console.error('Fetch Error:', err);
      toast.error('Failed to load your dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'VERIFIED': return <Badge className="bg-green-100 text-green-700 hover:bg-green-200 border-none px-3 py-1 rounded-full">Verified</Badge>;
      case 'REJECTED': return <Badge className="bg-red-100 text-red-700 hover:bg-red-200 border-none px-3 py-1 rounded-full">Rejected</Badge>;
      case 'PENDING': return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-200 border-none px-3 py-1 rounded-full">Pending Review</Badge>;
      default: return <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-200 border-none px-3 py-1 rounded-full">{status}</Badge>;
    }
  };

  const getSentimentBadge = (sentiment: string) => {
    switch (sentiment?.toUpperCase()) {
      case 'POSITIVE': return <Badge className="bg-green-50 text-green-700 border-green-100 text-[10px] px-1.5 py-0 h-5">Positive</Badge>;
      case 'NEGATIVE': return <Badge className="bg-red-50 text-red-700 border-red-100 text-[10px] px-1.5 py-0 h-5">Negative</Badge>;
      default: return <Badge className="bg-slate-50 text-slate-600 border-slate-100 text-[10px] px-1.5 py-0 h-5">Neutral</Badge>;
    }
  };

  return (
    <div className="pt-24 pb-12 px-4 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Merchant Dashboard
          </h1>
          <p className="text-slate-500 mt-1">Manage your business registrations and track customer feedback.</p>
        </div>
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            onClick={() => user && fetchDashboardData(user.id)} 
            className="h-12 rounded-xl border-purple-100 hover:bg-purple-50"
            disabled={isLoading}
          >
            <RefreshCw size={18} className={`mr-2 ${isLoading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
          <Button 
            onClick={() => navigate('/merchant/register')}
            className="h-12 rounded-xl bg-purple-600 hover:bg-purple-700 shadow-lg shadow-purple-100 px-6"
          >
            <Plus size={18} className="mr-2" /> Register New Business
          </Button>
        </div>
      </div>

      {isLoading && businesses.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="h-64 bg-white rounded-3xl border border-slate-100 animate-pulse" />
          ))}
        </div>
      ) : businesses.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-purple-100 shadow-xl max-w-2xl mx-auto">
          <div className="w-20 h-20 bg-purple-50 rounded-full flex items-center justify-center text-purple-600 mx-auto mb-6">
            <Building2 size={40} />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">No businesses registered</h2>
          <p className="text-slate-500 mb-8 px-8">You haven't registered any businesses yet. Start by creating your first business profile.</p>
          <Button 
            onClick={() => navigate('/merchant/register')}
            size="lg"
            className="bg-purple-600 rounded-xl px-8"
          >
            Add First Business
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8">
          <AnimatePresence>
            {businesses.map((biz) => (
              <motion.div
                key={biz.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="group"
              >
                <Card className="border-purple-100 shadow-xl hover:shadow-2xl transition-all duration-300 rounded-[2.5rem] overflow-hidden bg-white">
                  <div className={`h-2 ${
                    biz.status === 'VERIFIED' ? 'bg-green-500' : 
                    biz.status === 'REJECTED' ? 'bg-red-500' : 'bg-amber-500'
                  }`} />
                  
                  <div className="flex flex-col lg:flex-row">
                    <div className="lg:w-1/3 p-8 border-r border-slate-50">
                      <div className="flex justify-between items-start mb-6">
                        <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-purple-50 group-hover:text-purple-600 transition-colors">
                          <Building2 size={24} />
                        </div>
                        {getStatusBadge(biz.status)}
                      </div>
                      
                      <CardTitle className="text-2xl font-bold">{biz.business_name}</CardTitle>
                      <CardDescription className="font-mono text-xs mt-1 bg-slate-50 w-fit px-2 py-0.5 rounded mb-6">TIN: {biz.tin_number || 'Pending'}</CardDescription>
                      
                      {biz.status === 'REJECTED' && biz.rejection_reason && (
                        <div className="bg-red-50 p-5 rounded-[1.5rem] border border-red-100 mb-6">
                          <div className="flex items-center gap-2 text-red-700 font-bold text-sm mb-2 uppercase tracking-wider">
                            <AlertCircle size={16} /> Admin Rejection Comment
                          </div>
                          <p className="text-red-600 text-sm leading-relaxed font-medium bg-white/50 p-3 rounded-xl border border-red-50">"{biz.rejection_reason}"</p>
                          <Button 
                            variant="link" 
                            className="p-0 h-auto text-red-700 text-xs font-bold mt-4 hover:no-underline flex items-center group/btn"
                            onClick={() => navigate('/merchant/register')}
                          >
                            Resubmit Information <ChevronRight size={14} className="ml-1 group-hover/btn:translate-x-1 transition-transform" />
                          </Button>
                        </div>
                      )}

                      {biz.status === 'PENDING' && (
                        <div className="bg-amber-50 p-5 rounded-[1.5rem] border border-amber-100 mb-6">
                          <div className="flex items-center gap-2 text-amber-700 font-bold text-sm mb-2 uppercase tracking-wider">
                            <Clock size={16} /> Status: Reviewing
                          </div>
                          <p className="text-amber-600 text-sm leading-relaxed">
                            Our team is currently verifying your business documents. This typically takes 24-48 hours.
                          </p>
                        </div>
                      )}

                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs text-slate-400">
                          <span>Registered</span>
                          <span>{new Date(biz.created_at).toLocaleDateString()}</span>
                        </div>
                        {biz.license_url && (
                          <Button variant="outline" size="sm" asChild className="w-full text-slate-500 hover:text-purple-600 h-9 rounded-xl border-slate-100">
                            <a href={biz.license_url} target="_blank" rel="noopener noreferrer">
                              <ExternalLink size={14} className="mr-2" /> View Trade License
                            </a>
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="lg:w-2/3 bg-slate-50/30 p-8">
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center text-purple-600">
                            <Sparkles size={18} />
                          </div>
                          <h3 className="font-bold text-slate-900">Customer Insights & AI Analysis</h3>
                        </div>
                        {biz.feedbacks && biz.feedbacks.length > 0 && (
                          <Badge variant="outline" className="bg-white border-purple-100 text-purple-600">
                            {biz.feedbacks.length} Feedback{biz.feedbacks.length !== 1 ? 's' : ''}
                          </Badge>
                        )}
                      </div>

                      {biz.status !== 'VERIFIED' ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 mb-4">
                            <MessageSquare size={32} />
                          </div>
                          <p className="text-slate-500 font-medium">Feedback will be available once your business is verified.</p>
                          <p className="text-xs text-slate-400 mt-1 px-8">Customers can only submit feedback for verified businesses to ensure data integrity.</p>
                        </div>
                      ) : !biz.feedbacks || biz.feedbacks.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                          <div className="w-16 h-16 bg-purple-50 rounded-full flex items-center justify-center text-purple-200 mb-4">
                            <MessageSquare size={32} />
                          </div>
                          <p className="text-slate-400 font-medium">No customer feedback yet.</p>
                          <p className="text-xs text-slate-300 mt-1">Once customers start sharing their experiences, they will appear here with AI analysis.</p>
                        </div>
                      ) : (
                        <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                          {biz.feedbacks.map((fb) => (
                            <Card key={fb.id} className="border-purple-50 bg-white shadow-sm rounded-2xl overflow-hidden hover:border-purple-100 transition-colors">
                              <div className="p-4">
                                <div className="flex justify-between items-start gap-4 mb-3">
                                  <div className="flex items-center gap-2">
                                    {getSentimentBadge(fb.sentiment)}
                                    <Badge variant="outline" className="text-[10px] px-1.5 h-5 flex items-center gap-1">
                                      <Tag size={10} /> {fb.category || 'Uncategorized'}
                                    </Badge>
                                    <Badge variant="outline" className="text-[10px] px-1.5 h-5">Urgency: {fb.urgency_score}/10</Badge>
                                  </div>
                                  <span className="text-[10px] text-slate-400">{new Date(fb.created_at).toLocaleDateString()}</span>
                                </div>
                                
                                <div className="space-y-3">
                                  <div>
                                    <p className="text-sm text-slate-700 italic leading-relaxed font-medium">"{fb.text_content}"</p>
                                  </div>
                                  
                                  {fb.translation && (
                                    <div className="pt-3 border-t border-slate-50">
                                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-purple-500 uppercase tracking-widest mb-1">
                                        <Sparkles size={10} /> AI Agent Insight & Translation
                                      </div>
                                      <p className="text-sm text-slate-600 bg-purple-50/50 p-2 rounded-lg border border-purple-50">{fb.translation}</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </Card>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <div className="mt-20 relative rounded-[3rem] overflow-hidden bg-slate-900 p-8 md:p-12">
        <div className="absolute top-0 right-0 w-1/2 h-full opacity-30">
          <img 
            src="https://storage.googleapis.com/dala-prod-public-storage/generated-images/e25ade91-093d-44f4-a7b8-856fe5b0f5e6/merchant-dashboard-preview-6edd9449-1777787163029.webp" 
            alt="Decoration"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="relative z-10 max-w-lg">
          <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30 mb-4">Pro Insight</Badge>
          <h3 className="text-3xl font-bold text-white mb-4">Unlock Business Growth</h3>
          <p className="text-slate-400 mb-8 leading-relaxed">
            Seme Insight uses advanced AI to analyze sentiment and translate feedback. Use these insights to improve your service and grow your customer base.
          </p>
          <div className="flex items-center gap-6">
            <div className="flex -space-x-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="w-10 h-10 rounded-full border-2 border-slate-900 bg-slate-800 flex items-center justify-center overflow-hidden">
                  <img src={`https://i.pravatar.cc/100?u=${i}`} alt="user" />
                </div>
              ))}
            </div>
            <span className="text-sm text-slate-400 font-medium">Joined by 500+ businesses</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MerchantDashboard;