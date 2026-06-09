"use client";
/* eslint-disable @next/next/no-img-element */

import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import {
  CameraIcon,
  ChevronUp,
  ChevronDown,
  Lock,
  Users,
  Pencil,
  PencilIcon,
  PencilLine,
  Loader2,
  User,
  Mail,
  Building,
  Calendar,
  Save,
  CheckCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  updateProfile as updateProfileAction,
  changePassword as changePasswordAction,
} from "@/store/slices/authSlice";

// Custom Date Picker Component
function DatePicker({ value, onChange, placeholder = "Select date" }) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(value ? new Date(value) : null);
  const [step, setStep] = useState('year'); // 'year', 'month', 'day'
  const [tempYear, setTempYear] = useState(selectedDate ? selectedDate.getFullYear() : new Date().getFullYear());
  const [tempMonth, setTempMonth] = useState(selectedDate ? selectedDate.getMonth() : 0);
  const [tempDay, setTempDay] = useState(selectedDate ? selectedDate.getDate() : 1);
  const dropdownRef = useRef(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedDate(value ? new Date(value) : null);
    if (value) {
      const date = new Date(value);
      setTempYear(date.getFullYear());
      setTempMonth(date.getMonth());
      setTempDay(date.getDate());
    }
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setStep('year');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formatDate = (date) => {
    if (!date) return '';
    return date.toISOString().split('T')[0];
  };

  const formatDisplayDate = (date) => {
    if (!date) return placeholder;
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const handleYearSelect = (year) => {
    setTempYear(year);
    setStep('month');
  };

  const handleMonthSelect = (monthIndex) => {
    setTempMonth(monthIndex);
    setStep('day');
  };

  const handleDaySelect = (day) => {
    setTempDay(day);
    const newDate = new Date(tempYear, tempMonth, day);
    setSelectedDate(newDate);
    onChange({ target: { name: 'date_of_birth', value: formatDate(newDate) } });
    setIsOpen(false);
    setStep('year');
  };

  const getDaysInMonth = (year, month) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const resetSelection = () => {
    setStep('year');
    setTempYear(selectedDate ? selectedDate.getFullYear() : new Date().getFullYear());
    setTempMonth(selectedDate ? selectedDate.getMonth() : 0);
    setTempDay(selectedDate ? selectedDate.getDate() : 1);
  };

  const goBack = () => {
    if (step === 'month') setStep('year');
    else if (step === 'day') setStep('month');
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 100 }, (_, i) => currentYear - i); // Last 100 years
  const daysInMonth = getDaysInMonth(tempYear, tempMonth);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) resetSelection();
        }}
        className="w-full h-11 px-3 text-left bg-background border border-input rounded-md hover:bg-accent hover:text-accent-foreground focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 transition-colors flex items-center justify-between"
      >
        <span className={`text-sm ${selectedDate ? 'text-foreground' : 'text-muted-foreground'}`}>
          {formatDisplayDate(selectedDate)}
        </span>
        <Calendar size={16} className="text-muted-foreground" />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full bg-card border border-border rounded-lg shadow-lg p-4">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            {step !== 'year' && (
              <button
                onClick={goBack}
                className="p-1 hover:bg-accent rounded-md transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
            )}
            <div className="flex-1 text-center">
              <h3 className="text-sm font-semibold text-foreground">
                {step === 'year' && 'Select Year'}
                {step === 'month' && `Select Month (${tempYear})`}
                {step === 'day' && `Select Day (${monthNames[tempMonth]} ${tempYear})`}
              </h3>
            </div>
            <button
              onClick={() => {
                setIsOpen(false);
                setStep('year');
              }}
              className="p-1 hover:bg-accent rounded-md transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          {/* Content based on step */}
          {step === 'year' && (
            <div className="max-h-60 overflow-y-auto">
              <div className="grid grid-cols-4 gap-2">
                {years.map(year => (
                  <button
                    key={year}
                    onClick={() => handleYearSelect(year)}
                    className="p-2 text-sm hover:bg-accent rounded-md transition-colors hover:text-accent-foreground"
                  >
                    {year}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 'month' && (
            <div className="grid grid-cols-3 gap-2">
              {monthNames.map((month, index) => (
                <button
                  key={month}
                  onClick={() => handleMonthSelect(index)}
                  className="p-2 text-sm hover:bg-accent rounded-md transition-colors hover:text-accent-foreground"
                >
                  {month.slice(0, 3)}
                </button>
              ))}
            </div>
          )}

          {step === 'day' && (
            <div className="max-h-60 overflow-y-auto">
              <div className="grid grid-cols-7 gap-2">
                {days.map(day => (
                  <button
                    key={day}
                    onClick={() => handleDaySelect(day)}
                    className="p-2 text-sm hover:bg-accent rounded-md transition-colors hover:text-accent-foreground"
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Clear button */}
          {selectedDate && (
            <div className="mt-4 pt-3 border-t border-border">
              <button
                onClick={() => {
                  setSelectedDate(null);
                  onChange({ target: { name: 'date_of_birth', value: '' } });
                  setIsOpen(false);
                  setStep('year');
                }}
                className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Clear date
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function ProfileCard() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  // Required fields preserved exactly
  const [profileData, setProfileData] = useState({
    first_name: user?.first_name || "",
    last_name: user?.last_name || "",
    profile_picture: user?.profile_picture || "",
    // Additional optional fields
    gender: user?.gender || "",
    date_of_birth: "",
    email: user?.email || "",
    organization: user?.organization || "",
  });

  const [openSection, setOpenSection] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [passwordData, setPasswordData] = useState({
    old_password: "",
    new_password: "",
    confirm_new_password: "",
  });
  const [signedProfilePictureUrl, setSignedProfilePictureUrl] = useState(null);
  const [profilePictureLoading, setProfilePictureLoading] = useState(false);

  const signedUrlCache = useRef(new Map());
  const fileInputRef = useRef(null);

  const toggle = (section) =>
    setOpenSection(openSection === section ? null : section);

  useEffect(() => {
    if (user) {
      setProfileData((prev) => ({
        ...prev,
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        profile_picture: user.profile_picture || "",
        gender: user.gender || "",
        email: user.email || "",
        phone: user.phone || "",
        organization: user.organization || "",
        date_of_birth: user.date_of_birth || "",
      }));
    }
  }, [user]);

  // Generate signed URL for profile picture
  useEffect(() => {
    const generateSignedUrl = async () => {
      if (!profileData.profile_picture) {
        setSignedProfilePictureUrl(null);
        return;
      }

      if (signedUrlCache.current.has(profileData.profile_picture)) {
        setSignedProfilePictureUrl(
          signedUrlCache.current.get(profileData.profile_picture)
        );
        return;
      }

      setProfilePictureLoading(true);
      try {
        let fileKey = profileData.profile_picture;
        if (profileData.profile_picture.includes("contabostorage.com")) {
          const parts = profileData.profile_picture.split("/seninbox/");
          if (parts.length > 1) fileKey = parts[1];
        }
        const signedUrl = await getSignedUrlBatched(fileKey);
        signedUrlCache.current.set(profileData.profile_picture, signedUrl);
        setSignedProfilePictureUrl(signedUrl);
      } catch (err) {
        console.error(err);
        setSignedProfilePictureUrl(null);
      } finally {
        setProfilePictureLoading(false);
      }
    };

    generateSignedUrl();
  }, [profileData.profile_picture]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (profileData.birthday && name in profileData.birthday) {
      setProfileData((prev) => ({
        ...prev,
        birthday: { ...prev.birthday, [name]: value },
      }));
    } else {
      setProfileData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/"))
      return setError("Select an image file");
    if (file.size > 5 * 1024 * 1024) return setError("Max 5MB file size");

    setUploading(true);
    setError("");
    try {
      const ext = file.name.split(".").pop();
      const fileName = `profile-pictures/${user.id}_${Date.now()}.${ext}`;
      const uploadForm = new FormData();
        uploadForm.append("file", file);
        uploadForm.append("fileName", fileName);
        const uploadRes = await fetch("/api/upload-file", { method: "POST", body: uploadForm });
        const uploadResult = await uploadRes.json();
      if (!uploadResult.success) throw new Error(uploadResult.error);

      setProfileData((prev) => ({
        ...prev,
        profile_picture: uploadResult.publicUrl,
      }));
      const resultAction = await dispatch(
        updateProfileAction({
          profile_picture: uploadResult.publicUrl,
        })
      );
      if (updateProfileAction.fulfilled.match(resultAction))
        setMessage("Profile picture updated");
      else setMessage("Uploaded but not saved. Click Update Profile to save.");
    } catch (err) {
      console.error(err);
      setError("Failed to upload image: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleUpdate = async () => {
    setUpdating(true);
    setMessage("");
    setError("");
    try {
      const payload = {
        first_name: profileData.first_name,
        last_name: profileData.last_name,
        profile_picture: profileData.profile_picture,
        date_of_birth: profileData.date_of_birth || null,
        organization: profileData.organization,
      };

      console.log(payload, "payload");

      const resultAction = await dispatch(updateProfileAction(payload));
      if (updateProfileAction.fulfilled.match(resultAction))
        setMessage(`Profile updated successfully`);
      else setError(resultAction.payload?.message || "Update failed");
    } catch (err) {
      console.error(err);
      setError("Update failed");
    } finally {
      setUpdating(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordData.new_password !== passwordData.confirm_new_password) {
      return setError("Passwords do not match");
    }
    setChangingPassword(true);
    setError("");
    setMessage("");
    try {
      const resultAction = await dispatch(changePasswordAction(passwordData));
      if (changePasswordAction.fulfilled.match(resultAction)) {
        setMessage("Password changed successfully");
        setPasswordData({
          old_password: "",
          new_password: "",
          confirm_new_password: "",
        });
      } else
        setError(resultAction.payload?.message || "Failed to change password");
    } catch (err) {
      console.error(err);
      setError("Failed to change password");
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto mt-6 sm:mt-10">
      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-600 to-teal-700 px-6 py-8 text-white">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
              <User size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-semibold">Profile Settings</h1>
              <p className="text-teal-100 text-sm">Manage your account information</p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-8">
          {/* Profile Picture Section */}
          <div className="flex flex-col items-center space-y-4">
            <div className="relative group">
              <div className="relative w-32 h-32">
                {profilePictureLoading ? (
                  <div className="w-full h-full rounded-full bg-gray-200 animate-pulse flex items-center justify-center">
                    <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
                  </div>
                ) : (
                  <Image
                    src={
                      signedProfilePictureUrl ||
                      "https://www.svgrepo.com/show/384670/account-avatar-profile-user.svg"
                    }
                    alt="profile"
                    width={128}
                    height={128}
                    className="w-full h-full rounded-full object-cover border-4 border-white shadow-lg"
                    unoptimized={signedProfilePictureUrl ? true : false}
                  />
                )}

                {/* Upload Loading Overlay */}
                {uploading && (
                  <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center">
                    <div className="bg-white rounded-full p-3">
                      <Loader2 className="w-6 h-6 text-teal-600 animate-spin" />
                    </div>
                  </div>
                )}

                {/* Edit Button */}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="absolute bottom-2 right-2 bg-teal-600 hover:bg-teal-700 text-white p-2 rounded-full shadow-lg transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CameraIcon size={16} />
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>

            <div className="text-center">
              <p className="text-sm text-muted-foreground">
                Click the edit icon to change your profile picture
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Max 5MB • JPG, PNG, GIF
              </p>
            </div>
          </div>

          {/* Form Fields */}
          <div className="space-y-6">
            {/* Personal Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <User size={20} className="text-teal-600" />
                Personal Information
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="first_name" className="text-sm font-medium text-foreground">
                    First Name
                  </label>
                  <Input
                    id="first_name"
                    name="first_name"
                    value={profileData.first_name}
                    onChange={handleChange}
                    placeholder="Enter first name"
                    className="h-11 transition-colors focus:border-teal-500"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="last_name" className="text-sm font-medium text-foreground">
                    Last Name
                  </label>
                  <Input
                    id="last_name"
                    name="last_name"
                    value={profileData.last_name}
                    onChange={handleChange}
                    placeholder="Enter last name"
                    className="h-11 transition-colors focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="date_of_birth" className="text-sm font-medium text-foreground flex items-center gap-2">
                  <Calendar size={16} className="text-muted-foreground" />
                  Date of Birth
                </label>
                <DatePicker
                  value={profileData.date_of_birth}
                  onChange={handleChange}
                  placeholder="Select your date of birth"
                />
              </div>
            </div>

            {/* Account Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <Mail size={20} className="text-teal-600" />
                Account Information
              </h3>

              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium text-foreground flex items-center gap-2">
                  <Mail size={16} className="text-muted-foreground" />
                  Email Address
                </label>
                <Input
                  id="email"
                  name="email"
                  value={profileData.email}
                  onChange={handleChange}
                  placeholder="Enter email"
                  className="h-11 bg-muted/50 cursor-not-allowed"
                  disabled
                />
                <p className="text-xs text-muted-foreground">Email cannot be changed</p>
              </div>

              {(user?.organization_name || profileData.organization) && (
              <div className="space-y-2">
                <label htmlFor="organization" className="text-sm font-medium text-foreground flex items-center gap-2">
                  <Building size={16} className="text-muted-foreground" />
                  Organization
                </label>
                <Input
                  id="organization"
                  name="organization"
                  value={user?.organization_name || profileData.organization || ""}
                  onChange={handleChange}
                  placeholder="Enter organization"
                  className="h-11 bg-muted/50 cursor-not-allowed"
                  disabled
                />
                <p className="text-xs text-muted-foreground">Organization is managed by admin</p>
              </div>
              )}
            </div>
          </div>

          {/* Messages */}
          {message && (
            <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-lg text-green-800">
              <CheckCircle size={20} />
              <span className="text-sm font-medium">{message}</span>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
              <AlertCircle size={20} />
              <span className="text-sm font-medium">{error}</span>
            </div>
          )}

          {/* Save Button */}
          <div className="pt-4 border-t border-border">
            <Button
              onClick={handleUpdate}
              disabled={updating}
              className="w-full h-12 bg-teal-600 hover:bg-teal-700 text-white font-medium rounded-lg transition-all duration-200 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {updating ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Updating Profile...</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Save size={18} />
                  <span>Save Changes</span>
                </div>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Reusable Section Component
function Section({ label, value, sectionKey, children, toggle, openSection }) {
  return (
    <div className="border-b border-gray-200 dark:border-gray-700 pt-4 pb-4">
      <button
        onClick={() => toggle(sectionKey)} // <-- use toggle here
        className="w-full flex items-center justify-between text-left hover:bg-sidebar px-2 py-2 rounded-lg cursor-pointer"
      >
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-base font-medium">{value}</p>
        </div>
        <span className="text-xl">
          {openSection === sectionKey ? <ChevronUp /> : <ChevronDown />}
        </span>
      </button>

      <div
        className={`overflow-hidden transition-all duration-300 ${
          openSection === sectionKey ? "max-h-fit mt-3" : "max-h-0"
        }`}
      >
        <div className="p-4 rounded-lg border border-gray-400">{children}</div>
      </div>
    </div>
  );
}

