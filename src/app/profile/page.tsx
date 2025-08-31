
"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import type { User } from '@/lib/types';
import { ArrowLeft, User as UserIcon, CreditCard, Phone, Upload } from 'lucide-react';
import Image from 'next/image';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';


const profileSchema = z.object({
  fullName: z.string().min(3, 'Nama lengkap minimal 3 karakter.'),
  ktp: z.string().length(16, 'Nomor KTP harus 16 digit.'),
  phoneNumber: z.string().min(10, 'Nomor telepon minimal 10 digit.'),
  photo: z.custom<FileList>().optional(),
});

type ProfileFormData = z.infer<typeof profileSchema>;

export default function ProfilePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  
  const form = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: '',
      ktp: '',
      phoneNumber: '',
    },
  });

  useEffect(() => {
    setIsMounted(true);
    const userStr = localStorage.getItem('currentUser');
    if (userStr) {
      const user = JSON.parse(userStr);
      setCurrentUser(user);
      form.reset({
        fullName: user.fullName || '',
        ktp: user.ktp || '',
        phoneNumber: user.phoneNumber || '',
      });
      if(user.photoUrl) {
          setPreviewImage(user.photoUrl);
      }
    } else {
      router.push('/login');
    }
  }, [router, form]);

  const handleFileToDataUrl = (file: File, callback: (url: string) => void) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      callback(reader.result as string);
    };
    reader.readAsDataURL(file);
  };
  
  const onSubmit: SubmitHandler<ProfileFormData> = (data) => {
    if (!currentUser) return;
    
    const { photo, ...profileData } = data;

    const updateUserData = (photoUrl?: string) => {
        let users: User[] = JSON.parse(localStorage.getItem('motivator-users') || '[]');
        
        const updatedUser: User = { 
            ...currentUser, 
            ...profileData,
            ...(photoUrl && { photoUrl: photoUrl }),
        };

        // Update user in the main list
        const userIndex = users.findIndex(u => u.id === currentUser.id);
        if (userIndex !== -1) {
            users[userIndex] = updatedUser;
        } else if (currentUser.role === 'admin') {
            // Admin user might not be in the list, handle this case if needed
        }

        localStorage.setItem('motivator-users', JSON.stringify(users));
        localStorage.setItem('currentUser', JSON.stringify(updatedUser));
        setCurrentUser(updatedUser);

        toast({
            title: 'Sukses!',
            description: 'Profil Anda berhasil diperbarui.',
        });
    }

    if (photo && photo.length > 0) {
        handleFileToDataUrl(photo[0], (photoUrl) => {
            updateUserData(photoUrl);
            setPreviewImage(photoUrl);
        });
    } else {
        updateUserData();
    }
  };

  if (!isMounted || !currentUser) {
    return null; // Or a loading spinner
  }

  return (
    <div className="container mx-auto p-4 md:p-8">
      <Button variant="outline" size="sm" className="mb-4" onClick={() => router.push('/')}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Kembali ke Dashboard
      </Button>
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Edit Profil</CardTitle>
          <CardDescription>Perbarui informasi pribadi Anda di sini.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="flex items-center space-x-4">
                    <Avatar className="h-24 w-24">
                        <AvatarImage src={previewImage || undefined} alt={currentUser.username} />
                        <AvatarFallback>{currentUser.username.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>

                    <FormField
                        control={form.control}
                        name="photo"
                        render={({ field: { onChange, ...rest } }) => (
                            <FormItem>
                            <FormLabel>Ubah Foto Profil</FormLabel>
                            <FormControl>
                                <Input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => {
                                        if (e.target.files && e.target.files.length > 0) {
                                            const file = e.target.files[0];
                                            onChange(e.target.files);
                                            const reader = new FileReader();
                                            reader.onloadend = () => {
                                                setPreviewImage(reader.result as string);
                                            };
                                            reader.readAsDataURL(file);
                                        }
                                    }}
                                />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                </div>

                <FormField
                  control={form.control}
                  name="fullName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama Lengkap</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="Masukkan nama lengkap Anda" {...field} className="pl-9" />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="ktp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nomor KTP</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="16 digit nomor KTP" {...field} className="pl-9" />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phoneNumber"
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
              <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
