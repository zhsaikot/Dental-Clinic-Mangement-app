import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, addDoc, onSnapshot, query, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { Patient, PatientReport } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Plus, Search, Edit2, Trash2, FileText, Image as ImageIcon, X, Camera } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function Patients({ clinicId }: { clinicId: string }) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isReportsOpen, setIsReportsOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [newPatient, setNewPatient] = useState({ name: '', email: '', phone: '', dob: '' });
  
  const [reportType, setReportType] = useState<'prescription' | 'xray' | 'report' | 'other'>('report');
  const [reportNotes, setReportNotes] = useState('');
  const [reportImage, setReportImage] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const q = query(collection(db, `clinics/${clinicId}/patients`));
    const unsub = onSnapshot(q, (snapshot) => {
      setPatients(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Patient)));
    });
    return () => unsub();
  }, [clinicId]);

  const handleAddPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, `clinics/${clinicId}/patients`), {
        ...newPatient,
        clinicId,
        reports: []
      });
      toast.success('Patient added successfully');
      setIsAddOpen(false);
      setNewPatient({ name: '', email: '', phone: '', dob: '' });
    } catch (error) {
      toast.error('Failed to add patient');
    }
  };

  const handleUpdatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPatient || !editingPatient.id) return;
    try {
      const { id, ...data } = editingPatient;
      await updateDoc(doc(db, `clinics/${clinicId}/patients`, id), data);
      toast.success('Patient updated successfully');
      setIsEditOpen(false);
      setEditingPatient(null);
    } catch (error) {
      toast.error('Failed to update patient');
    }
  };

  const handleDeletePatient = async (id: string) => {
    if (!confirm('Are you sure you want to delete this patient?')) return;
    try {
      await deleteDoc(doc(db, `clinics/${clinicId}/patients`, id));
      toast.success('Patient deleted successfully');
    } catch (error) {
      toast.error('Failed to delete patient');
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 800000) { // 800KB limit
      toast.error('Image is too large. Max 800KB allowed.');
      return;
    }
    setUploading(true);
    const reader = new FileReader();
    reader.onloadend = () => {
      setReportImage(reader.result as string);
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleAddReport = async () => {
    if (!selectedPatient || !selectedPatient.id || !reportImage) return;
    try {
      const newReport: PatientReport = {
        id: crypto.randomUUID(),
        type: reportType,
        date: new Date().toISOString(),
        imageUrl: reportImage,
        notes: reportNotes
      };
      const updatedReports = [...(selectedPatient.reports || []), newReport];
      await updateDoc(doc(db, `clinics/${clinicId}/patients`, selectedPatient.id), {
        reports: updatedReports
      });
      setSelectedPatient({ ...selectedPatient, reports: updatedReports });
      setReportImage('');
      setReportNotes('');
      toast.success('Report added successfully');
    } catch (error) {
      toast.error('Failed to add report');
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!selectedPatient || !selectedPatient.id) return;
    try {
      const updatedReports = (selectedPatient.reports || []).filter(r => r.id !== reportId);
      await updateDoc(doc(db, `clinics/${clinicId}/patients`, selectedPatient.id), {
        reports: updatedReports
      });
      setSelectedPatient({ ...selectedPatient, reports: updatedReports });
      toast.success('Report deleted');
    } catch (error) {
      toast.error('Failed to delete report');
    }
  };

  const filteredPatients = patients.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.phone.includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Patients</h1>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger
            render={
              <Button className="gap-2">
                <Plus className="w-4 h-4" /> Add Patient
              </Button>
            }
          />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Patient</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddPatient} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input id="name" value={newPatient.name} onChange={e => setNewPatient({...newPatient, name: e.target.value})} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={newPatient.email} onChange={e => setNewPatient({...newPatient, email: e.target.value})} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input id="phone" value={newPatient.phone} onChange={e => setNewPatient({...newPatient, phone: e.target.value})} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dob">Date of Birth</Label>
                <Input id="dob" type="date" value={newPatient.dob} onChange={e => setNewPatient({...newPatient, dob: e.target.value})} required />
              </div>
              <Button type="submit" className="w-full">Save Patient</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-2 max-w-sm">
        <Search className="w-4 h-4 text-neutral-400" />
        <Input 
          placeholder="Search patients..." 
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="bg-white"
        />
      </div>

      <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>DOB</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredPatients.map((patient) => (
              <TableRow key={patient.id}>
                <TableCell className="font-medium">{patient.name}</TableCell>
                <TableCell>{patient.email}</TableCell>
                <TableCell>{patient.phone}</TableCell>
                <TableCell>{patient.dob}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => { setSelectedPatient(patient); setIsReportsOpen(true); }}>
                      <FileText className="w-4 h-4 text-primary" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => { setEditingPatient(patient); setIsEditOpen(true); }}>
                      <Edit2 className="w-4 h-4 text-neutral-500" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => patient.id && handleDeletePatient(patient.id)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filteredPatients.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-neutral-500">
                  No patients found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Edit Patient Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Patient Profile</DialogTitle>
          </DialogHeader>
          {editingPatient && (
            <form onSubmit={handleUpdatePatient} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Full Name</Label>
                <Input id="edit-name" value={editingPatient.name} onChange={e => setEditingPatient({...editingPatient, name: e.target.value})} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input id="edit-email" type="email" value={editingPatient.email} onChange={e => setEditingPatient({...editingPatient, email: e.target.value})} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Phone Number</Label>
                <Input id="edit-phone" value={editingPatient.phone} onChange={e => setEditingPatient({...editingPatient, phone: e.target.value})} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-dob">Date of Birth</Label>
                <Input id="edit-dob" type="date" value={editingPatient.dob} onChange={e => setEditingPatient({...editingPatient, dob: e.target.value})} required />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
                <Button type="submit">Update Patient</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Reports & Images Dialog */}
      <Dialog open={isReportsOpen} onOpenChange={setIsReportsOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Patient Reports & Images - {selectedPatient?.name}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-4">
            <div className="space-y-4 border-r pr-6">
              <h3 className="font-semibold text-sm">Add New Report</h3>
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={reportType} onValueChange={(v: any) => setReportType(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="prescription">Prescription</SelectItem>
                    <SelectItem value="xray">X-Ray</SelectItem>
                    <SelectItem value="report">Medical Report</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Input placeholder="Brief description..." value={reportNotes} onChange={e => setReportNotes(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Image</Label>
                <div className="flex flex-col items-center gap-2 p-4 border-2 border-dashed rounded-lg hover:bg-neutral-50 transition-colors cursor-pointer relative">
                  {reportImage ? (
                    <div className="relative w-full aspect-square">
                      <img src={reportImage} className="w-full h-full object-cover rounded-md" />
                      <button onClick={() => setReportImage('')} className="absolute -top-2 -right-2 bg-destructive text-white p-1 rounded-full shadow-lg">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <Camera className="w-8 h-8 text-neutral-300" />
                      <span className="text-xs text-neutral-500">Click to upload image</span>
                    </>
                  )}
                  <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" onChange={handleImageUpload} />
                </div>
              </div>
              <Button className="w-full" onClick={handleAddReport} disabled={!reportImage || uploading}>
                {uploading ? 'Uploading...' : 'Add Report'}
              </Button>
            </div>

            <div className="md:col-span-2">
              <h3 className="font-semibold text-sm mb-4">Medical History & Files</h3>
              <ScrollArea className="h-[400px]">
                <div className="grid grid-cols-2 gap-4">
                  {(selectedPatient?.reports || []).length === 0 && (
                    <div className="col-span-2 text-center py-20 text-neutral-400">
                      No reports uploaded yet.
                    </div>
                  )}
                  {selectedPatient?.reports?.map((report) => (
                    <div key={report.id} className="group relative border rounded-lg overflow-hidden bg-white shadow-sm hover:shadow-md transition-all">
                      <div className="aspect-video w-full bg-neutral-100 relative">
                        <img src={report.imageUrl} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <Button variant="secondary" size="sm" onClick={() => window.open(report.imageUrl)}>View</Button>
                          <Button variant="destructive" size="sm" onClick={() => handleDeleteReport(report.id)}>Delete</Button>
                        </div>
                      </div>
                      <div className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                            {report.type}
                          </span>
                          <span className="text-[10px] text-neutral-400">
                            {new Date(report.date).toLocaleDateString()}
                          </span>
                        </div>
                        {report.notes && <p className="text-xs text-neutral-600 truncate">{report.notes}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

