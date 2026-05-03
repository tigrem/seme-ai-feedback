import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { MessageSquare, Send, CheckCircle2, Sparkles, AlertCircle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';

interface Merchant {
  id: string;
  business_name: string;
}

const PublicFeedback = () => {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [selectedMerchant, setSelectedMerchant] = useState('');
  const [feedback, setFeedback] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    fetchVerifiedMerchants();
  }, []);

  const fetchVerifiedMerchants = async () => {
    setIsFetching(true);
    try {
      const { data, error } = await supabase
        .from('merchant_profiles')
        .select('id, business_name')
        .eq('status', 'VERIFIED')
        .order('business_name', { ascending: true });

      if (error) throw error;
      setMerchants(data || []);
    } catch (err: any) {
      console.error('Error fetching merchants:', err);
      toast.error('Failed to load businesses');
    } finally {
      setIsFetching(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMerchant) {
      toast.error('Please select a business');
      return;
    }
    if (!feedback.trim()) {
      toast.error('Please enter your feedback');
      return;
    }

    setIsLoading(true);

    try {
      // The feedback is now processed entirely by the Edge Function to ensure 
      // that the "Agentic Analysis" (translation, sentiment, etc.) is consistent 
      // before the database record is finalized or to avoid duplicate inserts.
      
      // Trigger AI Analysis
      const { data, error: analyzeErr } = await supabase.functions.invoke('analyze-feedback', {
        body: { merchantId: selectedMerchant, textContent: feedback }
      });

      if (analyzeErr) throw analyzeErr;

      setIsSubmitted(true);
      toast.success('Feedback submitted! Thank you for your input.');
      setFeedback('');
      setSelectedMerchant('');
    } catch (err: any) {
      console.error('Submission error:', err);
      toast.error('Failed to submit feedback. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full text-center p-8 bg-white rounded-2xl border border-purple-100 shadow-xl"
        >
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center text-green-600 mx-auto mb-6">
            <CheckCircle2 size={40} />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Thank You!</h2>
          <p className="text-slate-600 mb-8">
            Your feedback has been received and will be processed by our AI to help the business improve.
          </p>
          <Button onClick={() => setIsSubmitted(false)} variant="outline" className="w-full">
            Submit another feedback
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-64px)] pt-24 pb-12 px-4 max-w-4xl mx-auto flex flex-col md:flex-row gap-12 items-start">
      <div className="flex-1 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-4xl font-extrabold text-slate-900 leading-tight">
            Speak Your Mind, <br />
            <span className="text-purple-600">Help Businesses Grow.</span>
          </h1>
          <p className="text-slate-600 mt-4 text-lg">
            Seme Insight connects you directly with verified Ethiopian businesses. Your feedback is translated and analyzed using AI to ensure it's understood and acted upon.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
          <div className="p-4 bg-purple-50 rounded-xl border border-purple-100">
            <Sparkles className="text-purple-600 mb-2" size={20} />
            <h4 className="font-semibold text-slate-900">AI Analysis</h4>
            <p className="text-xs text-slate-500">We analyze sentiment and urgency automatically.</p>
          </div>
          <div className="p-4 bg-cyan-50 rounded-xl border border-cyan-100">
            <AlertCircle className="text-cyan-600 mb-2" size={20} />
            <h4 className="font-semibold text-slate-900">Multilingual</h4>
            <p className="text-xs text-slate-500">Support for Amharic and English.</p>
          </div>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="w-full max-w-md shrink-0"
      >
        <Card className="border-purple-100 shadow-xl overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-purple-600 to-cyan-500" />
          <CardHeader>
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 mb-4">
              <MessageSquare size={24} />
            </div>
            <CardTitle>Submit Feedback</CardTitle>
            <CardDescription>
              Select a business and tell us about your experience
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="merchant">Select Business</Label>
                <Select onValueChange={setSelectedMerchant} required value={selectedMerchant}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={isFetching ? "Loading businesses..." : "Which business did you visit?"} />
                  </SelectTrigger>
                  <SelectContent>
                    {isFetching ? (
                      <div className="flex items-center justify-center py-4">
                        <Loader2 className="h-4 w-4 animate-spin text-purple-600" />
                      </div>
                    ) : merchants.length === 0 ? (
                      <div className="text-center py-4 text-sm text-slate-500">No verified businesses found</div>
                    ) : (
                      merchants.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.business_name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <p className="text-[10px] text-slate-400">Only verified businesses are listed</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="feedback">Your Experience</Label>
                <Textarea
                  id="feedback"
                  placeholder="Tell us what happened... (Amharic or English)"
                  className="min-h-[150px] resize-none focus-visible:ring-purple-500"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  required
                />
              </div>
            </CardContent>
            <CardFooter className="bg-slate-50 border-t border-slate-100 py-6">
              <Button
                type="submit"
                className="w-full bg-purple-600 hover:bg-purple-700 h-12 rounded-xl"
                disabled={isLoading || isFetching}
              >
                {isLoading ? (
                  <>
                    <Sparkles className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing Feedback...
                  </>
                ) : (
                  <>
                    Submit Feedback
                    <Send size={18} className="ml-2" />
                  </>
                )}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </motion.div>
    </div>
  );
};

export default PublicFeedback;