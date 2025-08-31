
"use client";

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useWatch, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import type { ManagementUser, User as CurrentUser } from '@/lib/types';
import { ArrowLeft, Building, Home, Pencil, Phone, PlusCircle, Trash2, User as UserIcon } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';


const managementUserSchema = z.object({
  name: z.string().min(3, 'Nama wajib diisi.'),
  position: z.enum(['bsi', 'bsu', 'nasabah'], { required_error: "Posisi wajib dipilih." }),
  bsuName: z.string().optional(),
  phone: z.string().min(10, 'Nomor telepon minimal 10 digit.'),
  address: z.string().min(5, 'Alamat wajib diisi.'),
}).refine(data => data.position !== 'bsu' || (data.position === 'bsu' && data.bsuName && data.bsuName.length > 0), {
    message: "Nama BSU wajib diisi untuk pengurus BSU.",
    path: ["bsuName"],
}).refine(data => data.position !== 'nasabah' || (data.position === 'nasabah' && data.bsuName && data.bsuName.length > 0), {
    message: "Nama BSU wajib diisi untuk nasabah.",
    path: ["bsuName"],
});

type ManagementUserFormData = z.infer<typeof managementUserSchema>;


export default function ManagementPage() {
    const router = useRouter();
    const { toast } = useToast();
    const [managementUsers, setManagementUsers] = useState<ManagementUser[]>([]);
    const [isMounted, setIsMounted] = useState(false);
    const [editingUser, setEditingUser] = useState<ManagementUser | null>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);

    const form = useForm<ManagementUserFormData>({
        resolver: zodResolver(managementUserSchema),
        defaultValues: {
            name: '',
            position: undefined,
            bsuName: '',
            phone: '',
            address: '',
        }
    });

    const positionValue = useWatch({
        control: form.control,
        name: 'position',
    });
    
    useEffect(() => {
        setIsMounted(true);
        const userStr = localStorage.getItem('currentUser') || 'null';
        const user = JSON.parse(userStr) as CurrentUser;
        if (!user) {
            toast({ variant: 'destructive', title: 'Akses Ditolak', description: 'Anda harus login untuk mengakses halaman ini.' });
            router.push('/login');
            return;
        }
        setCurrentUser(user);

        const storedUsers = JSON.parse(localStorage.getItem('motivator-management-users') || '[]');
        setManagementUsers(storedUsers);
    }, [router, toast]);

    useEffect(() => {
        if(isMounted) {
            localStorage.setItem('motivator-management-users', JSON.stringify(managementUsers));
        }
    }, [managementUsers, isMounted]);
    
    // Set default position based on user role when dialog opens for a new user
    useEffect(() => {
        if (!editingUser && currentUser) {
            let defaultPosition: 'bsi' | 'bsu' | 'nasabah' | undefined = undefined;
            if (currentUser.role === 'admin') defaultPosition = 'bsi';
            if (currentUser.role === 'motivator') defaultPosition = 'bsu';
            if (currentUser.role === 'manager') defaultPosition = 'nasabah';
            form.reset({
                name: '',
                position: defaultPosition,
                bsuName: '',
                phone: '',
                address: '',
            });
        }
    }, [isDialogOpen, editingUser, currentUser, form]);

    useEffect(() => {
        if (editingUser) {
          form.reset({
            name: editingUser.name,
            position: editingUser.position,
            bsuName: editingUser.bsuName || '',
            phone: editingUser.phone,
            address: editingUser.address,
          });
        }
      }, [editingUser, form]);

    const handleOpenDialog = (user: ManagementUser | null) => {
        setEditingUser(user);
        setIsDialogOpen(true);
    };

    const handleDelete = (userId: string) => {
        setManagementUsers(prev => prev.filter(u => u.id !== userId));
        toast({ title: 'Sukses', description: 'Data berhasil dihapus.' });
    };

    const onSubmit: SubmitHandler<ManagementUserFormData> = (data) => {
        if (editingUser) {
            setManagementUsers(prev => prev.map(u => u.id === editingUser.id ? { ...u, ...data } : u));
            toast({ title: 'Sukses', description: 'Data berhasil diperbarui.' });
        } else {
            const newUser: ManagementUser = { ...data, id: crypto.randomUUID() };
            setManagementUsers(prev => [...prev, newUser]);
            toast({ title: 'Sukses', description: 'Data baru berhasil ditambahkan.' });
        }
        setIsDialogOpen(false);
    };
    
    const positionLabels = {
        bsi: "Pengurus BSI",
        bsu: "Pengurus BSU",
        nasabah: "Nasabah",
    };

    const allowedPositions = useMemo(() => {
        if (!currentUser) return [];
        switch(currentUser.role) {
            case 'admin': return ['bsi', 'bsu'];
            case 'motivator': return ['bsu'];
            case 'manager': return ['nasabah'];
            default: return [];
        }
    }, [currentUser]);

    const filteredUsers = useMemo(() => {
        return managementUsers.filter(user => allowedPositions.includes(user.position));
    }, [managementUsers, allowedPositions]);
    
    if (!isMounted || !currentUser) {
        return null;
    }

    const getCardTitle = () => {
        if(!currentUser) return "Manajemen Data";
        switch(currentUser.role) {
            case 'admin': return "Manajemen Pengurus";
            case 'motivator': return "Manajemen Pengurus BSU";
            case 'manager': return "Manajemen Nasabah";
            default: return "Manajemen Data";
        }
    }
    
    const getCardDescription = () => {
        if(!currentUser) return "Kelola data.";
        switch(currentUser.role) {
            case 'admin': return "Kelola data pengurus Bank Sampah Induk & Unit.";
            case 'motivator': return "Kelola data pengurus Bank Sampah Unit.";
            case 'manager': return "Kelola data Nasabah.";
            default: return "Kelola data.";
        }
    }
     const getAddButtonLabel = () => {
        if(!currentUser) return "Tambah Data";
        switch(currentUser.role) {
            case 'admin': return "Tambah Pengurus";
            case 'motivator': return "Tambah Pengurus BSU";
            case 'manager': return "Tambah Nasabah";
            default: return "Tambah Data";
        }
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
                        <CardTitle>{getCardTitle()}</CardTitle>
                        <CardDescription>{getCardDescription()}</CardDescription>
                    </div>
                    <Button onClick={() => handleOpenDialog(null)}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        {getAddButtonLabel()}
                    </Button>
                </CardHeader>
                <CardContent>
                    <div className="border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nama</TableHead>
                                    <TableHead>Posisi</TableHead>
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
                                            <TableCell>
                                                <Badge variant={user.position === 'bsi' ? 'default' : user.position === 'bsu' ? 'secondary' : 'outline'}>
                                                    {positionLabels[user.position]}
                                                </Badge>
                                            </TableCell>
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
                                        <TableCell colSpan={6} className="h-24 text-center">
                                            Belum ada data yang ditambahkan.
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
                        <DialogTitle>{editingUser ? 'Edit' : 'Tambah'} Data</DialogTitle>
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
                                            <Input placeholder="Masukkan nama" {...field} className="pl-9" />
                                        </div>
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="position"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Posisi</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value} disabled={!!editingUser}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Pilih posisi" />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {currentUser?.role === 'admin' && <SelectItem value="bsi">Pengurus BSI</SelectItem>}
                                            {currentUser?.role === 'admin' && <SelectItem value="bsu">Pengurus BSU</SelectItem>}
                                            {currentUser?.role === 'motivator' && <SelectItem value="bsu">Pengurus BSU</SelectItem>}
                                            {currentUser?.role === 'manager' && <SelectItem value="nasabah">Nasabah</SelectItem>}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            {(positionValue === 'bsu' || positionValue === 'nasabah') && (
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
                            )}
                            <FormField
                                control={form.control}
                                name="phone"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Nomor Telepon</FormLabel>
                                    <FormControl>
                                        <div className="relative">
                                            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input placeholder="Nomor telepon aktif" {...field} className="pl-9" />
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
                                            <Textarea placeholder="Alamat lengkap" {...field} className="pl-9" />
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

    