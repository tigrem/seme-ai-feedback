import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Upload, Building2, CreditCard, Mail, UserPlus, CheckCircle2, ArrowRight, Lock } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

const MerchantRegister = () => {
  const [formData, setFormData] = useState({
    businessName: '',
    email: '',
    tinNumber: '',
    password: '', 
  });
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const navigate = useNavigate();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      const allowedTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];
      
      if (!allowedTypes.includes(selectedFile.type)) {
        toast.error('Please upload a PDF or image (PNG, JPG, JPEG)');
        e.target.value = '';
        setFile(null);
        return;
      }

      if (selectedFile.size > 10 * 1024 * 1024) { 
        toast.error('File size must be less than 10MB');
        e.target.value = '';
        setFile(null);
        return;
      }

      setFile(selectedFile);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isSupabaseConfigured) {
      toast.error('Supabase is not configured.');
      return;
    }

    if (!file) {
      toast.error('Please upload your Trade License document');
      return;
    }

    setIsLoading(true);

    try {
      console.log('Starting registration:', formData.email);
      const registrationPassword = formData.password || 'TemporaryPass123!';

      // 1. Sign up/Add business via Edge Function
      const { data: signupData, error: signupInvokeError } = await supabase.functions.invoke('signup-bypass', {
        body: {
          email: formData.email,
          password: registrationPassword,
          metadata: {
            business_name: formData.businessName,
            role: 'MERCHANT'
          }
        }
      });

      if (signupInvokeError) {
        throw new Error(signupInvokeError.message || 'Could not reach signup service.');
      }

      if (signupData?.error) {
        throw new Error(signupData.error);
      }

      const userId = signupData.user.id;
      const profileId = signupData.profile.id;
      const isExistingUser = signupData.isExistingUser;

      if (isExistingUser) {
        toast.info('Account already exists. Adding this business to your existing account.');
      }

      // 2. Small delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      // 3. Sign in to get a session for Storage
      const { error: signinError } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: registrationPassword,
      });

      if (signinError && !isExistingUser) {
        throw new Error(`Login failed: ${signinError.message}`);
      }

      // 4. Upload file to Supabase Storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${fileExt}`;
      const filePath = `${userId}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('licenses')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true
        });

      if (uploadError) {
        throw new Error(`Document upload failed: ${uploadError.message}`);
      }

      // 5. Get the public URL
      const { data: { publicUrl } } = supabase.storage
        .from('licenses')
        .getPublicUrl(filePath);

      // 6. Update the specific profile created by Edge Function
      // CRITICAL: Clear rejection_reason when resubmitting
      const { error: profileError } = await supabase
        .from('merchant_profiles')
        .update({
          tin_number: formData.tinNumber,
          license_url: publicUrl,
          status: 'PENDING',
          rejection_reason: null // Clear previous rejection reason
        })
        .eq('id', profileId);

      if (profileError) {
        throw new Error(`Profile update failed: ${profileError.message}`);
      }

      setIsSuccess(true);
      toast.success(isExistingUser ? 'New business registration submitted!' : 'Registration submitted successfully!');
      
      // Save local user state if successful login
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session) {
        localStorage.setItem('seme_user', JSON.stringify({
          id: userId,
          email: formData.email,
          role: 'MERCHANT'
        }));
      }
    } catch (error: any) {
      console.error('Registration Flow Error:', error);
      toast.error(error.message || 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-4 py-12 bg-[#FAF5FF] pt-24">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full text-center p-10 bg-white rounded-[3rem] border border-purple-100 shadow-2xl"
        >
          <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center text-green-600 mx-auto mb-8">
            <CheckCircle2 size={48} />
          </div>
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Application Sent!</h2>
          <div className="space-y-4 text-slate-600 mb-10">
            <p>
              Your application for <span className="font-bold text-purple-600">{formData.businessName}</span> has been received.
            </p>
            <p className="text-sm">
              We will review your documents and notify you via email once verified.
            </p>
          </div>
          <div className="grid gap-3">
            <Button onClick={() => navigate('/merchant/dashboard')} size="lg" className="w-full bg-purple-600 hover:bg-purple-700 h-14 rounded-2xl text-lg font-bold">
              Go to Dashboard
            </Button>
            <Button onClick={() => navigate('/')} variant="ghost" size="lg" className="w-full h-14 rounded-2xl">
              Back to Home
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col lg:flex-row items-center justify-center px-4 py-12 gap-12 max-w-7xl mx-auto pt-24">
      <div className="flex-1 hidden lg:block">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          <img
            src="https://storage.googleapis.com/dala-prod-public-storage/generated-images/e25ade91-093d-44f4-a7b8-856fe5b0f5e6/merchant-onboarding-illustration-18911bdb-1777641231579.webp"
            alt="Merchant Registration"
            className="w-full h-auto rounded-[2.5rem] shadow-2xl"
          />
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg"
      >
        <Card className="border-purple-100 shadow-2xl rounded-[2.5rem] overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-purple-600 via-cyan-500 to-purple-600" />
          <CardHeader className="pt-8">
            <div className="w-14 h-14 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600 mb-6">
              <UserPlus size={28} />
            </div>
            <CardTitle className="text-3xl font-bold">Business Registration</CardTitle>
            <CardDescription className="text-base">
              Already have an account? Use your existing email to add more businesses.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="businessName" className="text-sm font-semibold text-slate-700">Official Business Name</Label>
                <div className="relative group">
                  <Building2 className="absolute left-3 top-3.5 h-4 w-4 text-slate-400 group-focus-within:text-purple-500 transition-colors" />
                  <Input id="businessName" placeholder="e.g. Kaldi's Coffee" className="pl-10 h-11 rounded-xl border-slate-200" value={formData.businessName} onChange={handleInputChange} required />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-semibold text-slate-700">Login Email</Label>
                  <div className="relative group">
                    <Mail className="absolute left-3 top-3.5 h-4 w-4 text-slate-400 group-focus-within:text-purple-500 transition-colors" />
                    <Input id="email" type="email" placeholder="contact@corp.com" className="pl-10 h-11 rounded-xl border-slate-200" value={formData.email} onChange={handleInputChange} required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tinNumber" className="text-sm font-semibold text-slate-700">TIN Number</Label>
                  <div className="relative group">
                    <CreditCard className="absolute left-3 top-3.5 h-4 w-4 text-slate-400 group-focus-within:text-purple-500 transition-colors" />
                    <Input id="tinNumber" placeholder="10-digit TIN" className="pl-10 h-11 rounded-xl border-slate-200" value={formData.tinNumber} onChange={handleInputChange} required />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-semibold text-slate-700">Account Password</Label>
                <div className="relative group">
                  <Lock className="absolute left-3 top-3.5 h-4 w-4 text-slate-400 group-focus-within:text-purple-500 transition-colors" />
                  <Input id="password" type="password" placeholder="Min 6 characters" className="pl-10 h-11 rounded-xl border-slate-200" value={formData.password} onChange={handleInputChange} minLength={6} required />
                </div>
                <p className="text-[10px] text-slate-400">If you already have an account, enter your current password.</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="license" className="text-sm font-semibold text-slate-700">Trade License Document</Label>
                <div className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all ${file ? 'border-green-300 bg-green-50/30' : 'border-purple-200 bg-purple-50/20 hover:border-purple-400 hover:bg-purple-50/50'}`}>
                  <input
                    type="file"
                    id="license"
                    className="hidden"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={handleFileChange}
                  />
                  <label htmlFor="license" className="cursor-pointer flex flex-col items-center">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${file ? 'bg-green-100 text-green-600' : 'bg-purple-100 text-purple-600'}`}>
                      <Upload className="h-6 w-6" />
                    </div>
                    <span className="text-sm font-bold text-slate-900">
                      {file ? file.name : 'Click to upload Trade License'}
                    </span>
                    <span className="text-xs text-slate-500 mt-1.5">PDF or Images (Max 10MB)</span>
                  </label>
                </div>
              </div>
            </CardContent>
            <div className="p-6 space-y-4">
              <Button type="submit" className="w-full bg-purple-600 hover:bg-purple-700 h-14 rounded-2xl text-lg font-bold shadow-lg shadow-purple-200" disabled={isLoading}>
                {isLoading ? 'Processing...' : 'Submit Application'}
              </Button>
              <div className="text-center">
                <Link to="/merchant/login" className="text-sm text-slate-500 hover:text-purple-600 font-medium flex items-center justify-center gap-1 group">
                  Already registered? <span className="font-bold underline decoration-purple-200">Log in to your dashboard</span>
                  <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>
          </form>
        </Card>
      </motion.div>
    </div>
  );
};

export default MerchantRegister;