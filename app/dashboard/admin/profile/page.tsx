'use client';

import { useEffect, useState } from 'react';
import { Camera, Loader2, Save, X } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  DashboardShell,
  DashboardPageHeader
} from '@/components/dashboard-shell';
import { authAPI, userAPI } from '@/lib/api-service';
import { getUploadUrl } from '@/lib/media-url';
import {
  IMAGE_FILE_ACCEPT,
  isAllowedImageFile,
  imageFileTypeError
} from '@/lib/image-upload';

const DEFAULT_AVATAR = '/avatar-placeholder.svg';

export default function AdminProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [profilePicture, setProfilePicture] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState(DEFAULT_AVATAR);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  useEffect(() => {
    async function load() {
      if (!authAPI.isAuthenticated()) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const data = await userAPI.getProfile();
        setFirstName(data.firstName || '');
        setLastName(data.lastName || '');
        setEmail(data.email || '');
        setProfilePicture(data.profilePicture || null);
        if (data.profilePicture) {
          setAvatarPreview(
            data.profilePicture.startsWith('data:image')
              ? data.profilePicture
              : getUploadUrl(data.profilePicture)
          );
        } else {
          setAvatarPreview(DEFAULT_AVATAR);
        }
      } catch {
        toast.error('Failed to load profile');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isAllowedImageFile(file)) {
      toast.error(imageFileTypeError());
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be 5MB or smaller');
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const syncHeaderUser = (updated: {
    firstName?: string;
    lastName?: string;
    profilePicture?: string;
  }) => {
    const stored = authAPI.getCurrentUser();
    if (!stored) return;
    localStorage.setItem(
      'user',
      JSON.stringify({
        ...stored,
        firstName: updated.firstName ?? stored.firstName,
        lastName: updated.lastName ?? stored.lastName,
        profilePicture: updated.profilePicture ?? stored.profilePicture
      })
    );
    window.dispatchEvent(new Event('profileUpdated'));
  };

  const handleCancel = () => {
    setEditMode(false);
    setAvatarFile(null);
    if (profilePicture) {
      setAvatarPreview(
        profilePicture.startsWith('data:image')
          ? profilePicture
          : getUploadUrl(profilePicture)
      );
    } else {
      setAvatarPreview(DEFAULT_AVATAR);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      let nextPicture = profilePicture;

      if (avatarFile) {
        const uploaded = await userAPI.uploadProfilePicture(avatarFile);
        nextPicture = uploaded.profilePicture || null;
      }

      const updated = await userAPI.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim()
      });

      const picture = nextPicture || updated.profilePicture || null;
      setFirstName(updated.firstName || '');
      setLastName(updated.lastName || '');
      setProfilePicture(picture);
      if (picture) {
        setAvatarPreview(
          picture.startsWith('data:image') ? picture : getUploadUrl(picture)
        );
      } else {
        setAvatarPreview(DEFAULT_AVATAR);
      }
      syncHeaderUser({
        firstName: updated.firstName,
        lastName: updated.lastName,
        profilePicture: picture || undefined
      });
      setEditMode(false);
      setAvatarFile(null);
      toast.success('Profile updated');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <DashboardPageHeader
        title="Profile"
        description="Update your name and profile photo."
      />

      <div className="dashboard-surface mx-auto max-w-xl space-y-6 p-5 md:p-6">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <div className="relative">
            <div className="h-24 w-24 overflow-hidden rounded-full border border-border bg-secondary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={avatarPreview}
                alt=""
                className="h-full w-full object-cover"
              />
            </div>
            {editMode ? (
              <label className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
                <Camera className="h-4 w-4" />
                <input
                  type="file"
                  accept={IMAGE_FILE_ACCEPT}
                  className="hidden"
                  onChange={handleAvatarChange}
                />
              </label>
            ) : null}
          </div>

          <div className="min-w-0 flex-1 space-y-4 text-center sm:text-left">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="firstName">First name</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  disabled={!editMode}
                  onChange={e => setFirstName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last name</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  disabled={!editMode}
                  onChange={e => setLastName(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={email} disabled />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-border/60 pt-4">
          {editMode ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                disabled={saving}>
                <X className="mr-2 h-4 w-4" />
                Cancel
              </Button>
              <Button type="button" onClick={handleSave} disabled={saving}>
                {saving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Save
              </Button>
            </>
          ) : (
            <Button type="button" onClick={() => setEditMode(true)}>
              Edit profile
            </Button>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
