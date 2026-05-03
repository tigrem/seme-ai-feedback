import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { CheckCircle, XCircle, ExternalLink, ShieldCheck, Users, Search, RefreshCw, MessageSquareQuote, Mail, AlertTriangle, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter, DialogClose, DialogHeader } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

interface Merchant {
  id: string | null;
  user_id: string;
  business_name: string;
  email: string;
  tin_number: string;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'INCOMPLETE';
  license_url: string;
  rejection_reason?: string;
  created_at: string;
}

const AdminDashboard = () => {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isActionLoading, setIsActionLoading] = useState<string | null>(null);
  
  // Rejection Modal State
  const [rejectionModalOpen, setRejectionModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedMerchant, setSelectedMerchant] = useState<Merchant | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const fetchMerchants = async () => {
    setIsLoading(true);
    try {
      const { data, error: rpcError } = await supabase.rpc('get_merchant_details');
      
      if (rpcError) {
        const { data: directData, error: directError } = await supabase
          .from('merchant_profiles')
          .select(`
            id,
            user_id,
            business_name,
            status,
            tin_number,
            license_url,
            rejection_reason,
            created_at,
            profiles:user_id (email)
          `)
          .order('created_at', { ascending: false });

        if (directError) throw directError;

        const transformedData = (directData || []).map((m: any) => ({
          ...m,
          email: m.profiles?.email || 'N/A'
        })) as Merchant[];
        
        setMerchants(transformedData);
      } else {
        setMerchants(data || []);
      }
    } catch (err: any) {
      console.error('Fetch Error:', err);
      toast.error(err.message || 'Failed to load merchant data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMerchants();
  }, []);

  const handleApprove = async (id: string) => {
    if (!id) return;
    setIsActionLoading(id);
    try {
      const { error } = await supabase.functions.invoke('approve-license', {
        body: { merchantId: id }
      });

      if (error) throw error;
      
      setMerchants(prev => prev.map(m => m.id === id ? { ...m, status: 'VERIFIED', rejection_reason: undefined } : m));
      toast.success('Merchant approved and notified!');
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to approve merchant');
    } finally {
      setIsActionLoading(null);
    }
  };

  const handleReject = async () => {
    if (!selectedMerchant || !selectedMerchant.id || !rejectionReason.trim()) {
      toast.error('Please provide a reason for rejection');
      return;
    }

    const merchantId = selectedMerchant.id;
    setIsActionLoading(merchantId);
    setRejectionModalOpen(false);

    try {
      const { error } = await supabase.functions.invoke('reject-license', {
        body: {
          merchantId: merchantId,
          rejectionReason: rejectionReason
        }
      });

      if (error) throw error;
      
      setMerchants(prev => prev.map(m => 
        m.id === merchantId ? { ...m, status: 'REJECTED', rejection_reason: rejectionReason } : m
      ));
      
      toast.success('Merchant rejected and notified');
      setRejectionReason('');
      setSelectedMerchant(null);
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to reject merchant');
    } finally {
      setIsActionLoading(null);
    }
  };

  const handleDelete = async () => {
    if (!selectedMerchant) return;
    
    // Use user_id for deletion to ensure profile and auth user are also removed
    const userId = selectedMerchant.user_id;
    const merchantId = selectedMerchant.id;
    
    // Use merchant.id for loading state if it exists, otherwise use user_id
    const actionId = merchantId || userId;
    
    setIsActionLoading(actionId);
    setDeleteDialogOpen(false);

    try {
      // Permanent deletion via Edge Function (handles Auth + Cascade)
      const { error: functionError } = await supabase.functions.invoke('delete-merchant', {
        body: { merchantId, userId }
      });
      
      if (functionError) throw functionError;

      // Update local state immediately
      setMerchants(prev => prev.filter(m => m.user_id !== userId));
      toast.success('Merchant account permanently deleted');
      
      // Force refetch to ensure synchronization with database
      await fetchMerchants();
    } catch (err: any) {
      console.error('Delete Error:', err);
      toast.error('Failed to delete merchant. ' + (err.message || ''));
    } finally {
      setIsActionLoading(null);
      setSelectedMerchant(null);
    }
  };

  const filteredMerchants = merchants.filter(m =>
    (m.business_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (m.tin_number || '').includes(searchTerm) ||
    (m.email || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    pending: merchants.filter(m => m.status === 'PENDING').length,
    verified: merchants.filter(m => m.status === 'VERIFIED').length,
    incomplete: merchants.filter(m => m.status === 'INCOMPLETE').length
  };

  return (
    <div className="pt-24 pb-12 px-4 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            < ShieldCheck className="text-purple-600" size={32} />
            Super-Admin Dashboard
          </h1>
          <p className="text-slate-500 mt-1">Review and manage merchant registrations</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="grid grid-cols-3 gap-4">
            <Card className="bg-purple-50/50 border-purple-100 px-4 py-2 flex flex-col justify-center min-w-[100px]">
              <span className="text-xs font-semibold text-purple-600 uppercase tracking-wider">Pending</span>
              <span className="text-2xl font-bold">{stats.pending}</span>
            </Card>
            <Card className="bg-cyan-50/50 border-cyan-100 px-4 py-2 flex flex-col justify-center min-w-[100px]">
              <span className="text-xs font-semibold text-cyan-600 uppercase tracking-wider">Verified</span>
              <span className="text-2xl font-bold">{stats.verified}</span>
            </Card>
            <Card className="bg-slate-50/50 border-slate-100 px-4 py-2 flex flex-col justify-center min-w-[100px]">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Incomplete</span>
              <span className="text-2xl font-bold">{stats.incomplete}</span>
            </Card>
          </div>
          <Button variant="outline" size="icon" onClick={fetchMerchants} disabled={isLoading} className="h-12 w-12 rounded-xl border-purple-100">
            <RefreshCw className={`h-5 w-5 text-purple-600 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      <Card className="border-purple-100 shadow-xl overflow-hidden rounded-2xl">
        <CardHeader className="bg-white border-b border-purple-50 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <CardTitle>Merchant Registrations</CardTitle>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search business, TIN, or email..."
                className="pl-10 h-11 rounded-xl border-slate-200"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50/50">
                <TableRow>
                  <TableHead className="font-semibold py-4">Business & Contact</TableHead>
                  <TableHead className="font-semibold">TIN Number</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="font-semibold">License</TableHead>
                  <TableHead className="text-right font-semibold pr-8">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence mode="popLayout">
                  {isLoading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <TableRow key={`skeleton-${i}`}>
                        <TableCell colSpan={5} className="py-8 text-center">
                          <div className="flex items-center justify-center gap-2 text-slate-400">
                            <RefreshCw className="h-4 w-4 animate-spin" /> Loading records...
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : filteredMerchants.map((merchant) => (
                    <motion.tr
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      key={merchant.user_id} 
                      className="hover:bg-purple-50/30 transition-colors group"
                    >
                      <TableCell className="py-4">
                        <div className="font-bold text-slate-900">{merchant.business_name || 'New Registration'}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-1">
                          <Mail size={12} /> {merchant.email}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-slate-600">{merchant.tin_number || 'N/A'}</TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Badge className={
                            merchant.status === 'VERIFIED' ? 'bg-green-100 text-green-700 hover:bg-green-200 border-none' :
                            merchant.status === 'PENDING' ? 'bg-amber-100 text-amber-700 hover:bg-amber-200 border-none' :
                            merchant.status === 'INCOMPLETE' ? 'bg-slate-100 text-slate-500 hover:bg-slate-200 border-none' :
                            'bg-red-100 text-red-700 hover:bg-red-200 border-none'
                          }>
                            {merchant.status}
                          </Badge>
                          {merchant.status === 'REJECTED' && merchant.rejection_reason && (
                            <span className="text-[10px] text-red-500 italic max-w-[150px] truncate" title={merchant.rejection_reason}>
                              "{merchant.rejection_reason}"
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {merchant.license_url ? (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            asChild
                            className="text-purple-600 hover:text-purple-700 hover:bg-purple-100 h-9 rounded-lg"
                          >
                            <a href={merchant.license_url} target="_blank" rel="noopener noreferrer">
                              <ExternalLink size={14} className="mr-1.5" /> View
                            </a>
                          </Button>
                        ) : (
                          <span className="text-xs text-slate-400 flex items-center gap-1">
                            <AlertTriangle size={12} /> No file
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right pr-8">
                        <div className="flex justify-end gap-2 items-center">
                          {merchant.status === 'PENDING' && merchant.id ? (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-red-600 border-red-100 hover:bg-red-50 h-9 rounded-lg px-3"
                                disabled={isActionLoading === merchant.id || isActionLoading === merchant.user_id}
                                onClick={() => {
                                  setSelectedMerchant(merchant);
                                  setRejectionModalOpen(true);
                                }}
                              >
                                <XCircle size={16} className="mr-1.5" /> Reject
                              </Button>
                              <Button
                                size="sm"
                                className="bg-purple-600 hover:bg-purple-700 h-9 rounded-lg px-3"
                                disabled={isActionLoading === merchant.id || isActionLoading === merchant.user_id}
                                onClick={() => handleApprove(merchant.id!)}
                              >
                                {isActionLoading === merchant.id || isActionLoading === merchant.user_id ? (
                                  <RefreshCw className="h-4 w-4 animate-spin mr-1.5" />
                                ) : (
                                  <CheckCircle size={16} className="mr-1.5" />
                                )}
                                Approve
                              </Button>
                            </>
                          ) : (
                            <div className="flex flex-col items-end mr-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                {merchant.status === 'INCOMPLETE' ? 'Awaiting Form' : 'Processed'}
                              </span>
                              <span className="text-[10px] text-slate-300">
                                {merchant.created_at ? new Date(merchant.created_at).toLocaleDateString() : 'N/A'}
                              </span>
                            </div>
                          )}
                          
                          <Button
                            size="icon"
                            variant="ghost"
                            className="text-slate-400 hover:text-red-600 h-9 w-9 rounded-lg transition-colors"
                            disabled={isActionLoading === (merchant.id || merchant.user_id)}
                            onClick={() => {
                              setSelectedMerchant(merchant);
                              setDeleteDialogOpen(true);
                            }}
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </TableCell>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </TableBody>
            </Table>
          </div>
          {!isLoading && filteredMerchants.length === 0 && (
            <div className="py-20 text-center bg-slate-50/30">
              <Users className="mx-auto h-12 w-12 text-slate-300 mb-4" />
              <p className="text-slate-500 font-medium">No records matching your search</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Rejection Reason Modal */}
      <Dialog open={rejectionModalOpen} onOpenChange={setRejectionModalOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl p-0 overflow-hidden border-none shadow-2xl">
          <DialogHeader className="bg-red-50 p-6 flex flex-row items-center gap-4">
            <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center text-red-600 shrink-0">
              <MessageSquareQuote size={24} />
            </div>
            <div className="text-left">
              <DialogTitle className="text-xl font-bold text-slate-900">Reject Application</DialogTitle>
              <DialogDescription className="text-slate-500">Provide a reason for the merchant</DialogDescription>
            </div>
          </DialogHeader>
          
          <div className="p-6 space-y-4">
            <div className="space-y-2">
              <Label className="text-slate-700 font-semibold">Feedback for {selectedMerchant?.business_name}</Label>
              <Textarea 
                placeholder="Explain what was wrong with the license or data..."
                className="min-h-[120px] rounded-2xl border-slate-200 focus:ring-red-500"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
              />
              <p className="text-[10px] text-slate-400">This comment will be sent to the merchant via email.</p>
            </div>
          </div>

          <DialogFooter className="p-6 pt-0 flex flex-col sm:flex-row gap-3">
            <DialogClose asChild>
              <Button variant="outline" className="flex-1 rounded-xl h-12 border-slate-200">Cancel</Button>
            </DialogClose>
            <Button 
              className="flex-1 bg-red-600 hover:bg-red-700 rounded-xl h-12 font-bold"
              onClick={handleReject}
              disabled={!rejectionReason.trim()}
            >
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Alert */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="rounded-2xl border-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-bold">Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-500">
              This will permanently delete the merchant profile for <span className="font-bold text-slate-900">{selectedMerchant?.business_name || 'this user'}</span> and all associated business data. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700 rounded-xl"
            >
              Delete Merchant
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminDashboard;