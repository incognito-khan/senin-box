"use client";

import React, { memo } from "react";
import { UserPlus as HiOutlineUserAdd, Mail as HiOutlineMail, X as HiOutlineX, Trash2 as HiOutlineTrash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/utils";

const TeamTabComponent = ({
  role,
  invitations,
  members,
  memberProfilePictures,
  organization,
  user,
  setInviteDialogOpen,
  handleCancelInvitation,
  handleToggleAdmin,
  setConfirmRemoveDialog,
}) => {
  return (
    <>
      {role === "admin" && (
        <div className="mb-6">
          <Button
            onClick={() => setInviteDialogOpen(true)}
            className="bg-teal-600 hover:bg-teal-700 text-white"
          >
            <HiOutlineUserAdd className="mr-2" size={18} />
            Invite Member
          </Button>
        </div>
      )}

      {/* Pending Invitations */}
      {role === "admin" && invitations.length > 0 && (
        <div className="mb-8">
          <h3 className="text-sm font-medium text-gray-500 mb-3">Pending Invitations</h3>
          <div className="space-y-2">
            {invitations.map((invitation) => (
              <div
                key={invitation.id}
                className="flex items-center justify-between p-4 bg-yellow-50 border border-yellow-200 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <HiOutlineMail className="text-yellow-600" size={20} />
                  <div>
                    <p className="font-medium text-gray-800">{invitation.email}</p>
                    <p className="text-xs text-gray-500">
                      Expires: {new Date(invitation.expires_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleCancelInvitation(invitation.id)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <HiOutlineX size={18} />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Members List */}
      <div>
        <h3 className="text-sm font-medium text-gray-500 mb-3">Members</h3>
        <div className="space-y-2">
          {members.map((member, index) => (
            <div
              key={member.id || index}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 bg-card border border-border rounded-lg"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center">
                  {memberProfilePictures[member.id] ? (
                    <img
                      src={memberProfilePictures[member.id]}
                      alt={member.user_name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <span className="text-teal-600 font-medium">
                      {member.user_name?.charAt(0)?.toUpperCase() ||
                        member.user_email?.charAt(0)?.toUpperCase()}
                    </span>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-foreground">
                      {member.user_name || member.user_email}
                    </p>
                    {member.role === "admin" && (
                      <span className="text-xs bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full">
                        Admin
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500">{member.user_email}</p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-4 mt-2 sm:mt-0">
                <span className="text-sm text-gray-500">{formatBytes(member.storage_used)}</span>
                {role === "admin" &&
                  member.id &&
                  member.user_email !== organization.admin_email &&
                  member.user_email !== user?.email && (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleAdmin(member)}
                        className="text-teal-600 hover:text-teal-700 hover:bg-teal-50 cursor-pointer"
                      >
                        {member.role === "admin" ? "Remove Admin" : "Make Admin"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmRemoveDialog({ open: true, member })}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <HiOutlineTrash size={18} />
                      </Button>
                    </>
                  )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};

export const TeamTabContent = memo(TeamTabComponent);

