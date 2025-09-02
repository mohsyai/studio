
"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import type { ManagementUser, User as CurrentUserType } from '@/lib/types';
import { ArrowLeft, Building, Home, Pencil, Phone, PlusCircle, Trash2, User as UserIcon, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '@/lib/firebase/config';
import { doc, onSnapshot, collection, query, where, addDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';


const managementUserSchema = z.object({
  name: z.string().min(3, 'Nama wajib diisi.'),
  bsuName: z.string().min(1, 'Nama BSU wajib diisi.'),
  phone: z.string().min(10, 'Nomor telepon minimal 10 digit.'),
  address: z.string().min(5, 'Alamat wajib diisi.'),
});

type ManagementUserFormData = z.infer<typeof managementUserSchema>;

export default function CustomerManagementPage() {
    const router = useRouter();
    const { toast } = useToast();
    const [managementUsers, setManagementUsers] = useState<ManagementUser[]>([]);
    const [isMounted, setIsMounted] = useState(false);
    const [editingUser, setEditingUser] = useState<ManagementUser | null>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [currentUser, setCurrentUser] = useState<CurrentUserType | null>(null);

    const form = useForm<ManagementUserFormData>({
        resolver: zodResolver(managementUserSchema),
        defaultValues: {
            name: '',
            bsuName: '',
            phone: '',
            address: '',
        }
    });

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                const userDocRef = doc(db, 'users', user.uid);
                const unsubscribeUser = onSnapshot(userDocRef, (docSnap) => {
                    if (docSnap.exists() && docSnap.data().role === 'motivator') {
                        setCurrentUser({ id: docSnap.id, ...docSnap.data() } as CurrentUserType);
                    } else {
                        toast({ variant: 'destructive', title: 'Akses Ditolak', description: 'Hanya motivator yang dapat mengakses halaman ini.' });
                        router.push('/');
                    }
                     setIsMounted(true);
                });
                return () => unsubscribeUser();
            } else {
                router.push('/login');
            }
        });
        return () => unsubscribe();
    }, [router, toast]);

    useEffect(() => {
        if (currentUser) {
            const customersRef = collection(db, 'managementUsers');
            const q = query(customersRef, where('motivatorUid', '==', currentUser.id));
            const unsubscribe = onSnapshot(q, (snapshot) => {
                const customersList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ManagementUser));
                setManagementUsers(customersList);
            });
            return () => unsubscribe();
        }
    }, [currentUser]);

    useEffect(() => {
        if (editingUser) {
          form.reset({
            name: editingUser.name,
            bsuName: editingUser.bsuName || '',
            phone: editingUser.phone,
            address: editingUser.address,
          });
        } else {
            form.reset({
                name: '',
                bsuName: '',
                phone: '',
                address: '',
            });
        }
      }, [editingUser, form, isDialogOpen]);

    const handleOpenDialog = (user: ManagementUser | null) => {
        setEditingUser(user);
        setIsDialogOpen(true);
    };

    const handleDelete = async (userId: string) => {
        try {
            await deleteDoc(doc(db, 'managementUsers', userId));
            toast({ title: 'Sukses', description: 'Data nasabah berhasil dihapus.' });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Gagal', description: 'Gagal menghapus data nasabah.'});
            console.error(error);
        }
    };

    const onSubmit: SubmitHandler<ManagementUserFormData> = async (data) => {
        if (!currentUser) return;
        try {
            if (editingUser) {
                const userRef = doc(db, 'managementUsers', editingUser.id);
                await updateDoc(userRef, { ...data, position: 'nasabah' });
                toast({ title: 'Sukses', description: 'Data nasabah berhasil diperbarui.' });
            } else {
                await addDoc(collection(db, 'managementUsers'), {
                    ...data,
                    position: 'nasabah',
                    motivatorUid: currentUser.id,
                    createdAt: serverTimestamp(),
                });
                toast({ title: 'Sukses', description: 'Nasabah baru berhasil ditambahkan.' });
            }
            setIsDialogOpen(false);
        } catch (error) {
             toast({ variant: 'destructive', title: 'Gagal', description: 'Gagal menyimpan data nasabah.'});
             console.error(error);
        }
    };
    
    const filteredUsers = managementUsers.filter(user => user.position === 'nasabah');
    
    if (!isMounted) {
        return (
             <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="container mx-auto p-4 md:p-8">
             <Button variant="outline" size="sm" className="mb-4" onClick={() => router.push('/')}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Kembali ke Dashboard
            </Button>
            <Card>
                <CardHeader className="flex-row justify-between items-start">
                    <div>
                        <CardTitle>Manajemen Data Nasabah</CardTitle>
                        <CardDescription>Kelola data nasabah yang terhubung dengan Anda.</CardDescription>
                    </div>
                    <Button onClick={() => handleOpenDialog(null)}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Tambah Nasabah
                    </Button>
                </CardHeader>
                <CardContent>
                    <div className="border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nama</TableHead>
                                    <TableHead>Nama BSU</TableHead>
                                    <TableHead>No. Telepon</TableHead>
                                    <TableHead>Alamat</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredUsers.length > 0 ? (
                                    filteredUsers.map(user => (
                                        <TableRow key={user.id}>
                                            <TableCell className="font-medium">{user.name}</TableCell>
                                            <TableCell>{user.bsuName || '-'}</TableCell>
                                            <TableCell>{user.phone}</TableCell>
                                            <TableCell className="max-w-xs truncate">{user.address}</TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(user)}>
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon" onClick={() => handleDelete(user.id)}>
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center">
                                            Belum ada data nasabah yang ditambahkan.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-xl">
                    <DialogHeader>
                        <DialogTitle>{editingUser ? 'Edit' : 'Tambah'} Data Nasabah</DialogTitle>
                    </DialogHeader>
                     <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Nama Lengkap</FormLabel>
                                    <FormControl>
                                        <div className="relative">
                                            <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input placeholder="Masukkan nama nasabah" {...field} className="pl-9" />
                                        </div>
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="bsuName"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Nama BSU</FormLabel>
                                    <FormControl>
                                        <div className="relative">
                                            <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input placeholder="Masukkan nama BSU" {...field} value={field.value || ''} className="pl-9" />
                                        </div>
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="phone"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Nomor Telepon</FormLabel>
                                    <FormControl>
                                        <div className="relative">
                                            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input placeholder="Nomor telepon aktif nasabah" {...field} className="pl-9" />
                                        </div>
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="address"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Alamat</FormLabel>
                                    <FormControl>
                                        <div className="relative">
                                            <Home className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                            <Textarea placeholder="Alamat lengkap nasabah" {...field} className="pl-9" />
                                        </div>
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <DialogFooter>
                                <DialogClose asChild>
                                <Button type="button" variant="secondary">Batal</Button>
                                </DialogClose>
                                <Button type="submit" disabled={form.formState.isSubmitting}>
                                    {form.formState.isSubmitting ? 'Menyimpan...' : 'Simpan'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
