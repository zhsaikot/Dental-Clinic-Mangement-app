import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, addDoc, onSnapshot, query, doc, updateDoc } from 'firebase/firestore';
import { Billing, Patient } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, DollarSign, FileText } from 'lucide-react';

export default function BillingComponent({ clinicId }: { clinicId: string }) {
  const [bills, setBills] = useState<Billing[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newBill, setNewBill] = useState({ patientId: '', amount: '', description: '' });

  useEffect(() => {
    const billUnsub = onSnapshot(collection(db, `clinics/${clinicId}/billing`), (s) => {
      setBills(s.docs.map(d => ({ id: d.id, ...d.data() } as Billing)));
    });
    const patUnsub = onSnapshot(collection(db, `clinics/${clinicId}/patients`), (s) => {
      setPatients(s.docs.map(d => ({ id: d.id, ...d.data() } as Patient)));
    });
    return () => { billUnsub(); patUnsub(); };
  }, [clinicId]);

  const handleAddBill = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, `clinics/${clinicId}/billing`), {
        patientId: newBill.patientId,
        clinicId,
        amount: parseFloat(newBill.amount),
        date: new Date().toISOString(),
        status: 'unpaid',
        description: newBill.description
      });
      toast.success('Invoice created');
      setIsAddOpen(false);
      setNewBill({ patientId: '', amount: '', description: '' });
    } catch (error) {
      toast.error('Failed to create invoice');
    }
  };

  const markAsPaid = async (id: string) => {
    try {
      await updateDoc(doc(db, `clinics/${clinicId}/billing`, id), { status: 'paid' });
      toast.success('Marked as paid');
    } catch (error) {
      toast.error('Update failed');
    }
  };

  const getPatientName = (id: string) => patients.find(p => p.id === id)?.name || 'Unknown';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Billing</h1>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger
            render={
              <Button className="gap-2">
                <Plus className="w-4 h-4" /> Create Invoice
              </Button>
            }
          />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Invoice</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddBill} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Patient</Label>
                <Select onValueChange={v => setNewBill({...newBill, patientId: v})} required>
                  <SelectTrigger><SelectValue placeholder="Select Patient" /></SelectTrigger>
                  <SelectContent>
                    {patients.map(p => <SelectItem key={p.id} value={p.id!}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Amount ($)</Label>
                <Input type="number" step="0.01" value={newBill.amount} onChange={e => setNewBill({...newBill, amount: e.target.value})} required />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input value={newBill.description} onChange={e => setNewBill({...newBill, description: e.target.value})} required />
              </div>
              <Button type="submit" className="w-full">Create Invoice</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Patient</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bills.map((bill) => (
              <TableRow key={bill.id}>
                <TableCell className="font-medium">{getPatientName(bill.patientId)}</TableCell>
                <TableCell className="max-w-[200px] truncate">{bill.description}</TableCell>
                <TableCell className="font-mono">${bill.amount.toFixed(2)}</TableCell>
                <TableCell>{new Date(bill.date).toLocaleDateString()}</TableCell>
                <TableCell>
                  <Badge variant={bill.status === 'paid' ? 'default' : 'destructive'}>
                    {bill.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {bill.status === 'unpaid' && (
                    <Button size="sm" variant="outline" onClick={() => markAsPaid(bill.id!)}>Mark Paid</Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
