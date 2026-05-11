import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, addDoc, onSnapshot, query, doc, updateDoc } from 'firebase/firestore';
import { Appointment, Patient, Doctor } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, Calendar as CalendarIcon, Clock } from 'lucide-react';

export default function Appointments({ clinicId }: { clinicId: string }) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newApt, setNewApt] = useState({ patientId: '', doctorId: '', date: '', time: '', reason: '' });

  useEffect(() => {
    const aptUnsub = onSnapshot(collection(db, `clinics/${clinicId}/appointments`), (s) => {
      setAppointments(s.docs.map(d => ({ id: d.id, ...d.data() } as Appointment)));
    });
    const patUnsub = onSnapshot(collection(db, `clinics/${clinicId}/patients`), (s) => {
      setPatients(s.docs.map(d => ({ id: d.id, ...d.data() } as Patient)));
    });
    const docUnsub = onSnapshot(collection(db, `clinics/${clinicId}/doctors`), (s) => {
      setDoctors(s.docs.map(d => ({ id: d.id, ...d.data() } as Doctor)));
    });
    return () => { aptUnsub(); patUnsub(); docUnsub(); };
  }, [clinicId]);

  const handleAddAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, `clinics/${clinicId}/appointments`), {
        patientId: newApt.patientId,
        doctorId: newApt.doctorId,
        clinicId,
        dateTime: `${newApt.date}T${newApt.time}`,
        status: 'pending',
        reason: newApt.reason
      });
      toast.success('Appointment scheduled');
      setIsAddOpen(false);
      setNewApt({ patientId: '', doctorId: '', date: '', time: '', reason: '' });
    } catch (error) {
      toast.error('Failed to schedule appointment');
    }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      await updateDoc(doc(db, `clinics/${clinicId}/appointments`, id), { status });
      toast.success(`Status updated to ${status}`);
    } catch (error) {
      toast.error('Update failed');
    }
  };

  const getPatientName = (id: string) => patients.find(p => p.id === id)?.name || 'Unknown';
  const getDoctorName = (id: string) => doctors.find(d => d.id === id)?.name || 'Unknown';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Appointments</h1>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger
            render={
              <Button className="gap-2">
                <Plus className="w-4 h-4" /> New Appointment
              </Button>
            }
          />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Schedule Appointment</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddAppointment} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Patient</Label>
                <Select onValueChange={v => setNewApt({...newApt, patientId: v})} required>
                  <SelectTrigger><SelectValue placeholder="Select Patient" /></SelectTrigger>
                  <SelectContent>
                    {patients.map(p => <SelectItem key={p.id} value={p.id!}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Doctor</Label>
                <Select onValueChange={v => setNewApt({...newApt, doctorId: v})} required>
                  <SelectTrigger><SelectValue placeholder="Select Doctor" /></SelectTrigger>
                  <SelectContent>
                    {doctors.map(d => <SelectItem key={d.id} value={d.id!}>{d.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input type="date" value={newApt.date} onChange={e => setNewApt({...newApt, date: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <Label>Time</Label>
                  <Input type="time" value={newApt.time} onChange={e => setNewApt({...newApt, time: e.target.value})} required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Reason</Label>
                <Input value={newApt.reason} onChange={e => setNewApt({...newApt, reason: e.target.value})} required />
              </div>
              <Button type="submit" className="w-full">Schedule</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Patient</TableHead>
              <TableHead>Doctor</TableHead>
              <TableHead>Date & Time</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {appointments.map((apt) => (
              <TableRow key={apt.id}>
                <TableCell className="font-medium">{getPatientName(apt.patientId)}</TableCell>
                <TableCell>{getDoctorName(apt.doctorId)}</TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="flex items-center gap-1 text-sm"><CalendarIcon className="w-3 h-3" /> {apt.dateTime.split('T')[0]}</span>
                    <span className="flex items-center gap-1 text-xs text-neutral-500"><Clock className="w-3 h-3" /> {apt.dateTime.split('T')[1]}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={apt.status === 'confirmed' ? 'default' : apt.status === 'cancelled' ? 'destructive' : 'secondary'}>
                    {apt.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right space-x-2">
                  {apt.status === 'pending' && (
                    <>
                      <Button size="sm" variant="outline" onClick={() => updateStatus(apt.id!, 'confirmed')}>Confirm</Button>
                      <Button size="sm" variant="ghost" className="text-red-600" onClick={() => updateStatus(apt.id!, 'cancelled')}>Cancel</Button>
                    </>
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
