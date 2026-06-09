"use client";

import React, { useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { organizationService } from "@/lib/organizationService";
import { fetchUserProfile } from "@/store/slices/authSlice";
import { useAppDispatch } from "@/store/hooks";
import { Building2 as HiOutlineOfficeBuilding, Users as HiOutlineUserGroup, ShieldCheck as HiOutlineShieldCheck, CloudUpload as HiOutlineCloudUpload } from "lucide-react";

export default function OrganizationWelcomePopup({ isOpen, onClose, organizationName }) {
  const dispatch = useAppDispatch();

  const handleGetStarted = async () => {
    try {
      // Immediately set localStorage flag to prevent showing again
      localStorage.setItem('org_welcome_seen', 'true');
      await organizationService.markWelcomeSeen();
      // Refresh user profile to update has_seen_welcome flag
      dispatch(fetchUserProfile());
    } catch (error) {
      console.error("Failed to mark welcome as seen:", error);
    }
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md w-full bg-white border-0 rounded-2xl shadow-2xl p-0 overflow-hidden">
        <DialogTitle className="sr-only">
          Welcome to {organizationName || "Your Organization"}
        </DialogTitle>
        {/* Header with gradient */}
        <div className="bg-gradient-to-br from-teal-600 via-teal-700 to-teal-800 p-8 text-center text-white">
          <div className="w-16 h-16 mx-auto mb-4 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
            <HiOutlineOfficeBuilding className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Welcome to Your Organization! 🎉</h2>
          <p className="text-teal-100">
            {organizationName || "Your Organization"}
          </p>
        </div>

        {/* Content */}
        <div className="p-6">
          <p className="text-center text-gray-600 mb-6">
            Keep your organization&apos;s files safe & accessible with Senin Box 😊
          </p>

          <div className="space-y-4 mb-6">
            <div className="flex items-start gap-4 p-3 bg-gray-50 rounded-lg">
              <div className="p-2 bg-teal-100 rounded-lg">
                <HiOutlineUserGroup className="w-5 h-5 text-teal-600" />
              </div>
              <div>
                <h4 className="font-medium text-gray-800">Invite Your Team</h4>
                <p className="text-sm text-gray-500">Add team members and collaborate seamlessly</p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-3 bg-gray-50 rounded-lg">
              <div className="p-2 bg-teal-100 rounded-lg">
                <HiOutlineCloudUpload className="w-5 h-5 text-teal-600" />
              </div>
              <div>
                <h4 className="font-medium text-gray-800">Share Files</h4>
                <p className="text-sm text-gray-500">Upload and share files with your entire team</p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-3 bg-gray-50 rounded-lg">
              <div className="p-2 bg-teal-100 rounded-lg">
                <HiOutlineShieldCheck className="w-5 h-5 text-teal-600" />
              </div>
              <div>
                <h4 className="font-medium text-gray-800">Stay Secure</h4>
                <p className="text-sm text-gray-500">Your files are encrypted and protected</p>
              </div>
            </div>
          </div>

          <Button
            onClick={handleGetStarted}
            className="w-full bg-teal-700 hover:bg-teal-800 text-white py-3 rounded-lg font-medium"
          >
            Get Started
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

