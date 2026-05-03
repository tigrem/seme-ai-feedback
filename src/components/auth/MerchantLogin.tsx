import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Mail, Lock, LogIn, ArrowRight, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabase';

const MerchantLogin = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      });

      if (error) throw error;

      if (data.user) {
        // Fetch profile to confirm role
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .single();

        const userWithRole = {
          id: data.user.id,
          email: data.user.email,
          role: profile?.role || 'MERCHANT',
        };

        localStorage.setItem('seme_user', JSON.stringify(userWithRole));
        toast.success('Login successful!');
        
        if (userWithRole.role === 'ADMIN') {
          navigate('/admin/dashboard');
        } else {
          navigate('/merchant/dashboard');
        }
      }
    } catch (error: any) {
      console.error('Login error:', error);
      toast.error(error.message || 'Invalid email or password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col lg:flex-row items-center justify-center px-4 py-12 gap-12 max-w-7xl mx-auto pt-24">
      <div className="flex-1 hidden lg:block">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          <img
            src="https://storage.googleapis.com/dala-prod-public-storage/generated-images/e25ade91-093d-44f4-a7b8-856fe5b0f5e6/merchant-login-illustration-1b7e9c71-1777787163039.webp"
            alt="Merchant Login"
            className="w-full h-auto rounded-[2.5rem] shadow-2xl"
          />
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <Card className="border-purple-100 shadow-2xl rounded-3xl overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-purple-600 via-cyan-500 to-purple-600" />
          <CardHeader className="pt-8 text-center">
            <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600 mb-6 mx-auto">
              <Lock size={32} />
            </div>
            <CardTitle className="text-3xl font-bold">Merchant Login</CardTitle>
            <CardDescription className="text-base mt-2">
              Welcome back! Access your business dashboard.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleLogin}>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <div className="relative group">
                  <Mail className="absolute left-3 top-3.5 h-4 w-4 text-slate-400 group-focus-within:text-purple-500 transition-colors" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@company.com"
                    className="pl-10 h-12 rounded-xl border-slate-200"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                </div>
                <div className="relative group">
                  <Lock className="absolute left-3 top-3.5 h-4 w-4 text-slate-400 group-focus-within:text-purple-500 transition-colors" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    className="pl-10 h-12 rounded-xl border-slate-200"
                    value={formData.password}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-purple-600 hover:bg-purple-700 h-14 rounded-2xl text-lg font-bold shadow-lg shadow-purple-200 transition-all group"
                disabled={isLoading}
              >
                {isLoading ? 'Signing in...' : (
                  <span className="flex items-center justify-center gap-2">
                    Access Dashboard <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                  </span>
                )}
              </Button>

              <div className="text-center pt-4 border-t border-slate-100">
                <p className="text-slate-600">
                  New to Seme Insight?{' '}
                  <Link to="/merchant/register" className="text-purple-600 font-bold hover:underline">
                    Create account
                  </Link>
                </p>
              </div>
            </CardContent>
          </form>
        </Card>
      </motion.div>
    </div>
  );
};

export default MerchantLogin;