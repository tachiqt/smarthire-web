'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { authAPI, userAPI, documentAPI } from '@/lib/api-service';
import { getDocumentFileUrl, getUploadUrl } from '@/lib/media-url';
import {
  IMAGE_FILE_ACCEPT,
  isAllowedImageFile,
  imageFileTypeError
} from '@/lib/image-upload';
import { DocumentsManageModal } from '@/components/documents-manage-modal';
import {
  DashboardShell,
  DashboardPageHeader
} from '@/components/dashboard-shell';
import Link from 'next/link';
import {
  Mail,
  Phone,
  MapPin,
  User,
  Calendar,
  Edit2,
  Save,
  X,
  Upload,
  Download,
  Pencil,
  Trash2,
  Plus,
  FileText,
  Briefcase,
  GraduationCap,
  Award,
  Camera,
  Eye,
  Building,
  Clock,
  Shield,
  RefreshCw,
  AlertCircle,
  FileSpreadsheet,
  ExternalLink,
  Sparkles,
  Loader2
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';

const DEFAULT_AVATAR = '/avatar-placeholder.svg';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

function ApplicantProfilePageInner() {
  const user = authAPI.getCurrentUser();
  const searchParams = useSearchParams();
  const [editMode, setEditMode] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [avatar, setAvatar] = useState<string>(DEFAULT_AVATAR);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [documents, setDocuments] = useState<any[]>([]);
  const [showDocsModal, setShowDocsModal] = useState(false);
  const [experience, setExperience] = useState<any[]>([]);
  const [showExpModal, setShowExpModal] = useState(false);
  const [editingExp, setEditingExp] = useState<any | null>(null);
  const [expForm, setExpForm] = useState<any>({
    title: '',
    company: '',
    location: '',
    type: 'Full Time',
    start: '',
    end: ''
  });

  const [education, setEducation] = useState<any[]>([]);
  const [showEduModal, setShowEduModal] = useState(false);
  const [editingEdu, setEditingEdu] = useState<any | null>(null);
  const [eduForm, setEduForm] = useState<any>({
    degree: '',
    school: '',
    start: '',
    end: ''
  });

  const [certification, setCertification] = useState<any[]>([]);
  const [showCertModal, setShowCertModal] = useState(false);
  const [editingCert, setEditingCert] = useState<any | null>(null);
  const [certForm, setCertForm] = useState<any>({
    name: '',
    issuer: '',
    date: ''
  });

  const [fillingFromResume, setFillingFromResume] = useState(false);

  useEffect(() => {
    if (searchParams.get('manageDocs') === '1') {
      setShowDocsModal(true);
    }
  }, [searchParams]);

  useEffect(() => {
    async function fetchProfile() {
      if (!authAPI.isAuthenticated()) return;
      setLoading(true);
      try {
        const [profileData, documentsData] = await Promise.all([
          userAPI.getProfile(),
          documentAPI.getMyDocuments()
        ]);

        setProfile(profileData);
        // Set profile picture (either base64 or file path)
        if (profileData.profilePicture) {
          // Check if it's a base64 string
          if (profileData.profilePicture.startsWith('data:image')) {
            setAvatar(profileData.profilePicture);
          } else {
            setAvatar(getUploadUrl(profileData.profilePicture));
          }
        } else {
          setAvatar(DEFAULT_AVATAR);
        }
        setExperience(
          Array.isArray(profileData.experience) ? profileData.experience : []
        );
        setEducation(
          Array.isArray(profileData.education) ? profileData.education : []
        );
        setCertification(
          Array.isArray(profileData.certification)
            ? profileData.certification
            : []
        );
        setDocuments(documentsData || []);

        // Keep local session user in sync (Google accounts may lack fields)
        try {
          const stored = authAPI.getCurrentUser() || {};
          const merged = {
            ...stored,
            id: profileData._id || profileData.id || stored.id,
            email: profileData.email || stored.email,
            role: profileData.role || stored.role,
            firstName: profileData.firstName || stored.firstName,
            lastName: profileData.lastName || stored.lastName,
            profilePicture: profileData.profilePicture || stored.profilePicture
          };
          localStorage.setItem('user', JSON.stringify(merged));
          window.dispatchEvent(new Event('profileUpdated'));
        } catch {
          // ignore storage errors
        }
      } catch (err) {
        toast.error('Failed to load profile');
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, []);

  if (loading || !profile) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <RefreshCw className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              Loading your profile…
            </p>
          </div>
        </div>
      </DashboardShell>
    );
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const handleTextAreaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!isAllowedImageFile(file)) {
        toast.error(imageFileTypeError());
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image must be 5MB or smaller');
        return;
      }
      setAvatarFile(file);
      // Local preview only — never send base64 to the API (Firestore 1MB limit)
      setAvatar(URL.createObjectURL(file));
    }
  };

  const handleEdit = () => setEditMode(true);
  const handleCancel = () => {
    setEditMode(false);
    if (profile?.profilePicture) {
      setAvatar(
        profile.profilePicture.startsWith('data:image')
          ? profile.profilePicture
          : getUploadUrl(profile.profilePicture)
      );
    } else {
      setAvatar(DEFAULT_AVATAR);
    }
    setAvatarFile(null);
  };

  const handleSave = async () => {
    try {
      let nextPicture = profile.profilePicture;

      if (avatarFile) {
        const uploaded = await userAPI.uploadProfilePicture(avatarFile);
        nextPicture = uploaded.profilePicture;
      }

      const updatePayload: any = {
        firstName: profile.firstName,
        lastName: profile.lastName,
        phoneNumber: profile.phoneNumber,
        gender: profile.gender,
        dob: profile.dob,
        summary: profile.summary
      };
      // Only send address when it is a proper object (API validates .isObject())
      if (profile.address && typeof profile.address === 'object') {
        updatePayload.address = profile.address;
      }
      // Drop empty strings so express-validator `.optional()` skips them
      Object.keys(updatePayload).forEach(key => {
        if (updatePayload[key] === '' || updatePayload[key] == null) {
          delete updatePayload[key];
        }
      });
      const updated = await userAPI.updateProfile(updatePayload);
      const merged = {
        ...updated,
        profilePicture: nextPicture || updated.profilePicture
      };
      setProfile(merged);

      if (merged.profilePicture) {
        setAvatar(
          merged.profilePicture.startsWith('data:image')
            ? merged.profilePicture
            : getUploadUrl(merged.profilePicture)
        );
      } else {
        setAvatar(DEFAULT_AVATAR);
      }

      const currentUser = authAPI.getCurrentUser();
      if (currentUser) {
        const updatedUser = {
          ...currentUser,
          firstName: merged.firstName,
          lastName: merged.lastName,
          profilePicture: merged.profilePicture
        };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        window.dispatchEvent(new Event('profileUpdated'));
      }

      setEditMode(false);
      setAvatarFile(null);
      toast.success('Profile updated successfully!');
    } catch (err: any) {
      const data = err?.response?.data;
      const validationMsg = Array.isArray(data?.errors)
        ? data.errors.map((e: any) => e.msg).filter(Boolean).join(' ')
        : null;
      toast.error(
        validationMsg || data?.message || 'Failed to update profile.'
      );
    }
  };

  const age = profile.dob
    ? Math.max(
        0,
        new Date().getFullYear() - new Date(profile.dob).getFullYear()
      )
    : '-';

  // Calculate profile completion percentage based on uploaded documents
  const hasPDS = documents.some(doc => doc.type === 'pds');
  const resumeDoc = documents.find(doc => doc.type === 'resume');
  const hasResume = !!resumeDoc;
  const pdsDoc = documents.find(doc => doc.type === 'pds');
  const otherDocs = documents.filter(
    doc => !['pds', 'resume'].includes(doc.type)
  );

  const handleAutoFillFromResume = async () => {
    if (!resumeDoc?._id && !resumeDoc?.id) {
      toast.error('Upload a resume first from Manage Documents.');
      return;
    }
    setFillingFromResume(true);
    try {
      const docId = resumeDoc._id || resumeDoc.id;
      const result = await documentAPI.applyResumeToProfile(docId);
      const filled = result.profile || {};
      if (filled.summary != null) {
        setProfile((prev: any) => ({ ...prev, summary: filled.summary }));
      }
      if (Array.isArray(filled.experience)) setExperience(filled.experience);
      if (Array.isArray(filled.education)) setEducation(filled.education);
      if (Array.isArray(filled.certification))
        setCertification(filled.certification);
      toast.success(
        'Profile filled from your resume (summary, experience, education, certifications).'
      );
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          'Could not auto-fill from resume. Re-upload a text-based PDF.'
      );
    } finally {
      setFillingFromResume(false);
    }
  };

  const profileFields = [
    profile.firstName,
    profile.lastName,
    profile.phoneNumber,
    profile.address?.street,
    profile.gender,
    profile.dob,
    profile.summary,
    experience.length > 0,
    education.length > 0,
    certification.length > 0,
    hasPDS,
    hasResume
  ];
  const completedFields = profileFields.filter(Boolean).length;
  const completionPercentage = Math.round(
    (completedFields / profileFields.length) * 100
  );

  // Experience handlers
  const openAddExp = () => {
    setEditingExp(null);
    setExpForm({
      title: '',
      company: '',
      location: '',
      type: 'Full Time',
      start: '',
      end: ''
    });
    setShowExpModal(true);
  };

  const openEditExp = (exp: any, idx: number) => {
    setEditingExp({ ...exp, idx });
    setExpForm({ ...exp });
    setShowExpModal(true);
  };

  const handleExpFormChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setExpForm({ ...expForm, [e.target.name]: e.target.value });
  };

  const handleExpSave = async () => {
    let newExp = [...experience];
    if (editingExp) {
      newExp[editingExp.idx] = { ...expForm };
    } else {
      newExp.push({ ...expForm });
    }
    try {
      const updated = await userAPI.updateProfile({ experience: newExp });
      setExperience(updated.experience);
      toast.success('Experience saved!');
    } catch (err) {
      toast.error('Failed to save experience');
    }
    setShowExpModal(false);
    setEditingExp(null);
  };

  const handleExpDelete = async (idx: number) => {
    const newExp = experience.filter((_, i) => i !== idx);
    try {
      const updated = await userAPI.updateProfile({ experience: newExp });
      setExperience(updated.experience || []);
      toast.success('Experience removed');
    } catch (err) {
      toast.error('Failed to remove experience');
    }
  };

  // Education handlers
  const openAddEdu = () => {
    setEditingEdu(null);
    setEduForm({ degree: '', school: '', start: '', end: '' });
    setShowEduModal(true);
  };

  const openEditEdu = (edu: any, idx: number) => {
    setEditingEdu({ ...edu, idx });
    setEduForm({ ...edu });
    setShowEduModal(true);
  };

  const handleEduFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEduForm({ ...eduForm, [e.target.name]: e.target.value });
  };

  const handleEduSave = async () => {
    let newEdu = [...education];
    if (editingEdu) {
      newEdu[editingEdu.idx] = { ...eduForm };
    } else {
      newEdu.push({ ...eduForm });
    }
    try {
      const updated = await userAPI.updateProfile({ education: newEdu });
      setEducation(updated.education);
      toast.success('Education saved!');
    } catch (err) {
      toast.error('Failed to save education');
    }
    setShowEduModal(false);
    setEditingEdu(null);
  };

  const handleEduDelete = async (idx: number) => {
    const newEdu = education.filter((_, i) => i !== idx);
    try {
      const updated = await userAPI.updateProfile({ education: newEdu });
      setEducation(updated.education || []);
      toast.success('Education removed');
    } catch (err) {
      toast.error('Failed to remove education');
    }
  };

  // Certification handlers
  const openAddCert = () => {
    setEditingCert(null);
    setCertForm({ name: '', issuer: '', date: '' });
    setShowCertModal(true);
  };

  const openEditCert = (cert: any, idx: number) => {
    setEditingCert({ ...cert, idx });
    setCertForm({ ...cert });
    setShowCertModal(true);
  };

  const handleCertFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCertForm({ ...certForm, [e.target.name]: e.target.value });
  };

  const handleCertSave = async () => {
    let newCert = [...certification];
    if (editingCert) {
      newCert[editingCert.idx] = { ...certForm };
    } else {
      newCert.push({ ...certForm });
    }
    try {
      const updated = await userAPI.updateProfile({ certification: newCert });
      setCertification(updated.certification);
      toast.success('Certification saved!');
    } catch (err) {
      toast.error('Failed to save certification');
    }
    setShowCertModal(false);
    setEditingCert(null);
  };

  const handleCertDelete = async (idx: number) => {
    const newCert = certification.filter((_, i) => i !== idx);
    try {
      const updated = await userAPI.updateProfile({ certification: newCert });
      setCertification(updated.certification || []);
      toast.success('Certification removed');
    } catch (err) {
      toast.error('Failed to remove certification');
    }
  };

  return (
    <DashboardShell>
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <DashboardPageHeader
          title="Profile"
          description="Manage your professional profile and information."
          className="min-w-0 flex-1"
        />
        <div className="flex w-full min-w-0 flex-wrap gap-2 sm:w-auto sm:justify-end">
          {editMode ? (
            <>
              <Button
                variant="outline"
                className="flex-1 sm:flex-initial"
                onClick={handleCancel}>
                <X className="mr-2 h-4 w-4" />
                Cancel
              </Button>
              <Button className="flex-1 sm:flex-initial" onClick={handleSave}>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </Button>
            </>
          ) : (
            <Button className="w-full sm:w-auto" onClick={handleEdit}>
              <Edit2 className="mr-2 h-4 w-4" />
              Edit Profile
            </Button>
          )}
        </div>
      </div>

      <div className="grid min-w-0 gap-5 lg:grid-cols-3 lg:gap-6">
            {/* Left Sidebar - Profile Info */}
            <div className="order-1 min-w-0 space-y-5 lg:col-span-1 lg:space-y-6">
              {/* Profile Card */}
              <div className="dashboard-surface p-4 md:p-5">
                  <div className="flex flex-col items-center text-center">
                    {/* Avatar */}
                    <div className="relative mb-4">
                      <div className="h-24 w-24 overflow-hidden rounded-full border-4 border-background bg-muted shadow-md sm:h-32 sm:w-32">
                        <img
                          src={avatar}
                          alt="Profile"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      {editMode && (
                        <label className="absolute bottom-0 right-0 cursor-pointer rounded-full bg-primary p-2.5 text-primary-foreground shadow-lg transition-colors hover:bg-primary/90 sm:p-3">
                          <Camera className="h-4 w-4 sm:h-5 sm:w-5" />
                          <input
                            type="file"
                            accept={IMAGE_FILE_ACCEPT}
                            className="hidden"
                            onChange={handleAvatarChange}
                          />
                        </label>
                      )}
                    </div>

                    {/* Name */}
                    <div className="mb-2 w-full">
                      {editMode ? (
                        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
                          <Input
                            name="firstName"
                            value={profile.firstName || ''}
                            onChange={handleChange}
                            className="text-center sm:w-32"
                            placeholder="First"
                          />
                          <Input
                            name="lastName"
                            value={profile.lastName || ''}
                            onChange={handleChange}
                            className="text-center sm:w-32"
                            placeholder="Last"
                          />
                        </div>
                      ) : (
                        <h2 className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                          {profile.firstName} {profile.lastName}
                        </h2>
                      )}
                    </div>

                    {/* Role */}
                    <Badge variant="secondary" className="mb-4 capitalize">
                      {profile.role || 'Applicant'}
                    </Badge>

                    {/* Profile Completion */}
                    <div className="mb-2 w-full">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-sm font-medium text-foreground">
                          Profile Completion
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {completionPercentage}%
                        </span>
                      </div>
                      <Progress value={completionPercentage} className="h-2" />
                      {completionPercentage < 100 && (
                        <div className="mt-3 rounded-xl border border-primary/20 bg-primary/5 p-3">
                          <div className="flex items-start gap-2">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            <p className="text-left text-xs text-muted-foreground">
                              Complete your profile to improve job matches and
                              increase your chances of being hired!
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Contact Info */}
                  <Separator className="my-5" />
                  <div className="space-y-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {editMode ? (
                        <Input
                          name="email"
                          value={profile.email || ''}
                          onChange={handleChange}
                          className="min-w-0 flex-1"
                        />
                      ) : (
                        <span className="min-w-0 truncate text-sm text-muted-foreground">
                          {profile.email}
                        </span>
                      )}
                    </div>
                    <div className="flex min-w-0 items-center gap-3">
                      <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                      {editMode ? (
                        <Input
                          name="phoneNumber"
                          value={profile.phoneNumber || ''}
                          onChange={handleChange}
                          className="min-w-0 flex-1"
                          placeholder="Phone number"
                        />
                      ) : (
                        <span className="min-w-0 truncate text-sm text-muted-foreground">
                          {profile.phoneNumber || (
                            <span className="text-muted-foreground/60">—</span>
                          )}
                        </span>
                      )}
                    </div>
                    <div className="flex min-w-0 items-start gap-3">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                      {editMode ? (
                        <Input
                          name="address"
                          value={profile.address?.street || ''}
                          onChange={e =>
                            setProfile({
                              ...profile,
                              address: {
                                ...profile.address,
                                street: e.target.value
                              }
                            })
                          }
                          className="min-w-0 flex-1"
                          placeholder="Address"
                        />
                      ) : (
                        <span className="min-w-0 break-words text-sm text-muted-foreground">
                          {profile.address?.street || (
                            <span className="text-muted-foreground/60">—</span>
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Personal Info */}
                  <Separator className="my-5" />
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        Gender:{' '}
                        {editMode ? (
                          <select
                            name="gender"
                            value={profile.gender || ''}
                            onChange={handleChange}
                            className="ml-1 rounded-md border border-input bg-background px-2 py-1 text-foreground">
                            <option value="">Select</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                          </select>
                        ) : (
                          <span className="ml-1 text-foreground">
                            {profile.gender || (
                              <span className="text-muted-foreground/60">—</span>
                            )}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <Calendar className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        Birthday:{' '}
                        {editMode ? (
                          <Input
                            name="dob"
                            type="date"
                            value={profile.dob ? profile.dob.slice(0, 10) : ''}
                            onChange={handleChange}
                            className="ml-1 mt-1 w-full max-w-[11rem] sm:ml-2 sm:mt-0 sm:inline-flex"
                          />
                        ) : (
                          <span className="ml-1 text-foreground">
                            {profile.dob ? (
                              new Date(profile.dob).toLocaleDateString()
                            ) : (
                              <span className="text-muted-foreground/60">—</span>
                            )}
                            {profile.dob && (
                              <span className="ml-2 text-xs text-muted-foreground">
                                ({age} years old)
                              </span>
                            )}
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
              </div>

              {/* Documents Card */}
              <div className="dashboard-surface p-4 md:p-5">
                  <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <h2 className="text-base font-semibold text-foreground">
                      Documents &amp; ATS
                    </h2>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full sm:w-auto"
                      onClick={() => setShowDocsModal(true)}>
                      <Upload className="mr-2 h-4 w-4" />
                      Manage
                    </Button>
                  </div>
                <div className="space-y-4">
                  {!(hasPDS && hasResume) && (
                    <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3">
                      <div className="flex gap-2">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                        <div>
                          <p className="text-sm font-medium text-amber-900">
                            {!hasPDS && !hasResume
                              ? 'Upload PDS and Resume'
                              : !hasPDS
                                ? 'PDS still missing'
                                : 'Resume still missing'}
                          </p>
                          <p className="mt-0.5 text-xs text-amber-800">
                            Government jobs need PDS; private employers need a
                            Resume/CV. Use Manage to upload and run ATS analysis.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Uploaded docs */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Uploaded
                    </p>
                    {[
                      {
                        key: 'pds',
                        label: 'Personal Data Sheet',
                        sub: 'Government applications',
                        doc: pdsDoc
                      },
                      {
                        key: 'resume',
                        label: 'Resume / CV',
                        sub: 'Private sector + ATS',
                        doc: resumeDoc
                      }
                    ].map(item => (
                      <div
                        key={item.key}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
                          item.doc
                            ? 'border-emerald-200 bg-emerald-50/80'
                            : 'border-dashed border-border bg-muted/40'
                        }`}>
                        <div className="flex min-w-0 items-center gap-2.5">
                          <FileText
                            className={`h-4 w-4 shrink-0 ${
                              item.doc ? 'text-emerald-600' : 'text-muted-foreground'
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {item.doc?.title || item.label}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {item.doc
                                ? `Uploaded ${
                                    item.doc.createdAt
                                      ? new Date(
                                          item.doc.createdAt
                                        ).toLocaleDateString()
                                      : ''
                                  }`
                                : item.sub}
                            </p>
                          </div>
                        </div>
                        {item.doc ? (
                          <div className="flex shrink-0 items-center gap-1">
                            <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                              Ready
                            </Badge>
                            <Button size="sm" variant="ghost" asChild>
                              <a
                                href={getDocumentFileUrl(
                                  item.doc._id || item.doc.id
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Download">
                                <Download className="h-3.5 w-3.5" />
                              </a>
                            </Button>
                          </div>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-amber-300 text-amber-700">
                            Missing
                          </Badge>
                        )}
                      </div>
                    ))}

                    {otherDocs.length > 0 &&
                      otherDocs.map((doc: any) => (
                        <div
                          key={doc._id || doc.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2.5">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                              {doc.title || 'Other document'}
                            </p>
                            <p className="text-[11px] capitalize text-muted-foreground">
                              {doc.type}
                            </p>
                          </div>
                          <Button size="sm" variant="ghost" asChild>
                            <a
                              href={getDocumentFileUrl(doc._id || doc.id)}
                              target="_blank"
                              rel="noopener noreferrer">
                              <Download className="h-3.5 w-3.5" />
                            </a>
                          </Button>
                        </div>
                      ))}
                  </div>

                  {/* ATS teaser */}
                  <div className="rounded-xl border border-primary/15 bg-primary/[0.04] p-3">
                    <div className="mb-1.5 flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-primary" />
                      <p className="text-sm font-semibold text-foreground">
                        ATS analysis
                      </p>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      See your ATS score out of 100, keyword coverage, section
                      completeness, and improvement tips. Open Manage → ATS
                      Analysis to review the full breakdown or view your
                      ATS-optimized resume.
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-3 w-full"
                      onClick={() => setShowDocsModal(true)}
                      disabled={!hasPDS && !hasResume}>
                      <Eye className="mr-2 h-3.5 w-3.5" />
                      Open ATS &amp; uploads
                    </Button>
                  </div>

                  {/* PDS Templates */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        PDS templates
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        asChild
                        className="h-7 shrink-0 px-2">
                        <Link href="/dashboard/applicant/pds-template">
                          View all
                          <ExternalLink className="ml-1 h-3 w-3" />
                        </Link>
                      </Button>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-red-100 bg-red-50/80 p-2.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <FileText className="h-4 w-4 shrink-0 text-red-600" />
                        <p className="truncate text-xs font-medium text-foreground">
                          PDF · CS Form 212 (2017)
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 shrink-0"
                        asChild>
                        <a
                          href="https://lto.gov.ph/wp-content/uploads/2023/11/CS_Form_No._212_Revised-2017_Personal-Data-Sheet.pdf"
                          target="_blank"
                          rel="noopener noreferrer"
                          download>
                          <Download className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-green-100 bg-green-50/80 p-2.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <FileSpreadsheet className="h-4 w-4 shrink-0 text-green-600" />
                        <p className="truncate text-xs font-medium text-foreground">
                          Excel · CS Form 212 (2025)
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 shrink-0"
                        asChild>
                        <a
                          href="https://csc.gov.ph/downloads/category/540-csc-form-212-revised-2025-personal-data-sheet?download=3404:cs-form-no-212-revised-2025-personal-data-sheet"
                          target="_blank"
                          rel="noopener noreferrer"
                          download>
                          <Download className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              <DocumentsManageModal
                open={showDocsModal}
                onOpenChange={setShowDocsModal}
                documents={documents}
                onDocumentsChange={setDocuments}
                onProfileMaybeUpdated={async () => {
                  try {
                    const profileData = await userAPI.getProfile();
                    setProfile(profileData);
                    setExperience(
                      Array.isArray(profileData.experience)
                        ? profileData.experience
                        : []
                    );
                    setEducation(
                      Array.isArray(profileData.education)
                        ? profileData.education
                        : []
                    );
                    setCertification(
                      Array.isArray(profileData.certification)
                        ? profileData.certification
                        : []
                    );
                  } catch {
                    /* ignore refresh errors */
                  }
                }}
              />
            </div>

            {/* Main Content */}
            <div className="order-2 min-w-0 space-y-5 lg:col-span-2 lg:space-y-6">
              {hasResume && (
                <div className="dashboard-surface border-primary/20 bg-secondary/40 p-4 md:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          Auto-fill from your resume
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Use AI to populate work experience, education,
                          certifications, and summary from your uploaded
                          Resume/CV.
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={handleAutoFillFromResume}
                      disabled={fillingFromResume}
                      className="cta-primary w-full shrink-0 sm:w-auto">
                      {fillingFromResume ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Filling…
                        </>
                      ) : (
                        <>
                          <Sparkles className="mr-2 h-4 w-4" />
                          Fill profile with AI
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}

              {/* Professional Summary */}
              <div className="dashboard-surface p-4 md:p-5">
                <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-foreground md:text-lg">
                  <User className="h-5 w-5 text-primary" />
                  Professional Summary
                </h2>
                  {editMode ? (
                    <textarea
                      name="summary"
                      value={profile.summary || ''}
                      onChange={handleTextAreaChange}
                      className="min-h-[120px] w-full resize-none rounded-xl border border-input bg-background p-3 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring"
                      placeholder="Write a compelling professional summary that highlights your key skills, experience, and career objectives..."
                    />
                  ) : (
                    <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
                      {profile.summary ||
                        'Add a compelling professional summary that highlights your key skills, experience, and career objectives. This will help employers understand your background and goals.'}
                    </p>
                  )}
              </div>

              {/* Work Experience */}
              <div className="dashboard-surface p-4 md:p-5">
                  <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <h2 className="flex items-center gap-2 text-base font-semibold text-foreground md:text-lg">
                      <Briefcase className="h-5 w-5 text-primary" />
                      Work Experience
                    </h2>
                    <Button
                      size="sm"
                      className="w-full sm:w-auto"
                      onClick={openAddExp}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Experience
                    </Button>
                  </div>
                  <div className="space-y-3">
                    {experience.length === 0 ? (
                      <div className="py-8 text-center text-muted-foreground">
                        <Briefcase className="mx-auto mb-3 h-12 w-12 text-muted-foreground/40" />
                        <p className="text-sm">No work experience added yet</p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={openAddExp}
                          className="mt-3">
                          Add Your First Experience
                        </Button>
                      </div>
                    ) : (
                      experience.map((exp, i) => (
                        <div
                          key={i}
                          className="group min-w-0 rounded-xl border border-border/70 p-3 transition-colors hover:bg-muted/30 sm:p-4">
                          <div className="flex min-w-0 items-start justify-between gap-2">
                            <div className="min-w-0 flex-1 overflow-hidden">
                              <h3 className="break-words font-semibold text-foreground">
                                {exp.title}
                              </h3>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                                <span className="inline-flex items-center gap-1">
                                  <Building className="h-4 w-4 shrink-0" />
                                  {exp.company}
                                </span>
                                {exp.location ? (
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="h-4 w-4 shrink-0" />
                                    {exp.location}
                                  </span>
                                ) : null}
                              </div>
                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                <Badge variant="secondary" className="text-xs">
                                  {exp.type}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  {exp.start} - {exp.end}
                                </span>
                              </div>
                            </div>
                            <div className="flex shrink-0 gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:transition-opacity">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => openEditExp(exp, i)}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleExpDelete(i)}
                                className="text-destructive hover:text-destructive">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
              </div>

              {/* Education */}
              <div className="dashboard-surface p-4 md:p-5">
                  <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <h2 className="flex items-center gap-2 text-base font-semibold text-foreground md:text-lg">
                      <GraduationCap className="h-5 w-5 text-primary" />
                      Education
                    </h2>
                    <Button
                      size="sm"
                      className="w-full sm:w-auto"
                      onClick={openAddEdu}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Education
                    </Button>
                  </div>
                  <div className="space-y-3">
                    {education.length === 0 ? (
                      <div className="py-8 text-center text-muted-foreground">
                        <GraduationCap className="mx-auto mb-3 h-12 w-12 text-muted-foreground/40" />
                        <p className="text-sm">No education added yet</p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={openAddEdu}
                          className="mt-3">
                          Add Your Education
                        </Button>
                      </div>
                    ) : (
                      education.map((edu, i) => (
                        <div
                          key={i}
                          className="group min-w-0 rounded-xl border border-border/70 p-3 transition-colors hover:bg-muted/30 sm:p-4">
                          <div className="flex min-w-0 items-start justify-between gap-2">
                            <div className="min-w-0 flex-1 overflow-hidden">
                              <h3 className="break-words font-semibold text-foreground">
                                {edu.degree}
                              </h3>
                              <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                                <Building className="h-4 w-4 shrink-0" />
                                <span className="min-w-0 break-words">
                                  {edu.school}
                                </span>
                              </div>
                              <div className="mt-2 flex items-center gap-2">
                                <Clock className="h-4 w-4 text-muted-foreground" />
                                <span className="text-xs text-muted-foreground">
                                  {edu.start} - {edu.end}
                                </span>
                              </div>
                            </div>
                            <div className="flex shrink-0 gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:transition-opacity">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => openEditEdu(edu, i)}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleEduDelete(i)}
                                className="text-destructive hover:text-destructive">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
              </div>

              {/* Certifications */}
              <div className="dashboard-surface p-4 md:p-5">
                  <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <h2 className="flex items-center gap-2 text-base font-semibold text-foreground md:text-lg">
                      <Award className="h-5 w-5 text-primary" />
                      Certifications
                    </h2>
                    <Button
                      size="sm"
                      className="w-full sm:w-auto"
                      onClick={openAddCert}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Certification
                    </Button>
                  </div>
                  <div className="space-y-3">
                    {certification.length === 0 ? (
                      <div className="py-8 text-center text-muted-foreground">
                        <Award className="mx-auto mb-3 h-12 w-12 text-muted-foreground/40" />
                        <p className="text-sm">No certifications added yet</p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={openAddCert}
                          className="mt-3">
                          Add Your First Certification
                        </Button>
                      </div>
                    ) : (
                      certification.map((cert, i) => (
                        <div
                          key={i}
                          className="group min-w-0 rounded-xl border border-border/70 p-3 transition-colors hover:bg-muted/30 sm:p-4">
                          <div className="flex min-w-0 items-start justify-between gap-2">
                            <div className="min-w-0 flex-1 overflow-hidden">
                              <h3 className="break-words font-semibold text-foreground">
                                {cert.name}
                              </h3>
                              <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                                <Shield className="h-4 w-4 shrink-0" />
                                <span className="min-w-0 break-words">
                                  {cert.issuer}
                                </span>
                              </div>
                              <div className="mt-2 flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                <span className="text-xs text-muted-foreground">
                                  {cert.date}
                                </span>
                              </div>
                            </div>
                            <div className="flex shrink-0 gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:transition-opacity">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => openEditCert(cert, i)}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleCertDelete(i)}
                                className="text-destructive hover:text-destructive">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
              </div>
            </div>
          </div>

      {/* Modals */}
      {/* Experience Modal */}
      <Dialog open={showExpModal} onOpenChange={setShowExpModal}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingExp ? 'Edit' : 'Add'} Work Experience
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              name="title"
              value={expForm.title}
              onChange={handleExpFormChange}
              placeholder="Job Title"
            />
            <Input
              name="company"
              value={expForm.company}
              onChange={handleExpFormChange}
              placeholder="Company"
            />
            <Input
              name="location"
              value={expForm.location}
              onChange={handleExpFormChange}
              placeholder="Location"
            />
            <select
              name="type"
              value={expForm.type}
              onChange={handleExpFormChange}
              className="w-full rounded-md border border-input bg-background p-2 text-sm">
              <option value="Full Time">Full Time</option>
              <option value="Part Time">Part Time</option>
              <option value="Contract">Contract</option>
              <option value="Internship">Internship</option>
            </select>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Input
                name="start"
                type="text"
                value={expForm.start}
                onChange={handleExpFormChange}
                placeholder="Start (e.g. Apr 2020)"
              />
              <Input
                name="end"
                type="text"
                value={expForm.end}
                onChange={handleExpFormChange}
                placeholder="End (e.g. Present)"
              />
            </div>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setShowExpModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleExpSave}>Save</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Education Modal */}
      <Dialog open={showEduModal} onOpenChange={setShowEduModal}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingEdu ? 'Edit' : 'Add'} Education</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              name="degree"
              value={eduForm.degree}
              onChange={handleEduFormChange}
              placeholder="Degree"
            />
            <Input
              name="school"
              value={eduForm.school}
              onChange={handleEduFormChange}
              placeholder="School"
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Input
                name="start"
                type="text"
                value={eduForm.start}
                onChange={handleEduFormChange}
                placeholder="Start (e.g. 2014)"
              />
              <Input
                name="end"
                type="text"
                value={eduForm.end}
                onChange={handleEduFormChange}
                placeholder="End (e.g. 2016)"
              />
            </div>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setShowEduModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleEduSave}>Save</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Certification Modal */}
      <Dialog open={showCertModal} onOpenChange={setShowCertModal}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingCert ? 'Edit' : 'Add'} Certification
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              name="name"
              value={certForm.name}
              onChange={handleCertFormChange}
              placeholder="Certification Name"
            />
            <Input
              name="issuer"
              value={certForm.issuer}
              onChange={handleCertFormChange}
              placeholder="Issuer"
            />
            <Input
              name="date"
              type="text"
              value={certForm.date}
              onChange={handleCertFormChange}
              placeholder="Date (e.g. 2023)"
            />
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setShowCertModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleCertSave}>Save</Button>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}

export default function ApplicantProfilePage() {
  return (
    <Suspense
      fallback={
        <DashboardShell>
          <div className="flex min-h-[40vh] items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <RefreshCw className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">
                Loading your profile…
              </p>
            </div>
          </div>
        </DashboardShell>
      }>
      <ApplicantProfilePageInner />
    </Suspense>
  );
}
