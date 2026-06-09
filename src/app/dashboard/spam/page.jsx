"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useState } from 'react';
import { Info, File, User, Calendar, ChevronDown, LayoutGrid, List, Folder } from 'lucide-react';
import FileCard from '@/components/ui/file-card';
import { Button } from "@/components/ui/button";

export default function SpamPage() {
    const [view, setView] = useState("grid");

    const toggleView = () => {
        const newView = view === "grid" ? "list" : "grid";
        setView(newView);
        onChange && onChange(newView); // callback to parent
    };
    return (
        <div className='px-3 sm:px-4 py-4 sm:py-6 w-full'>
            <div className='flex justify-between items-center w-full'>
                <h3 className='text-xl sm:text-2xl font-medium'>Starred</h3>
                <div className='flex items-center gap-4'>
                    {/* <Button
                        variant="outline"
                        className="h-9 w-9 p-0 flex items-center justify-center rounded-xl cursor-pointer"
                        onClick={toggleView}
                    >
                        {view === "grid" ? (
                            <LayoutGrid size={18} />
                        ) : (
                            <List size={18} />
                        )}
                    </Button> */}
                    <Info size={18} className='cursor-pointer hidden sm:block' />
                </div>
            </div>
            <div className='w-full mt-20 sm:mt-40 flex flex-col items-center justify-center gap-1 px-4'>
                <img src="https://ssl.gstatic.com/docs/doclist/images/empty_state_spam.svg" alt="no files" className='w-40 sm:w-56' />
                <p className='font-semibold text-xl sm:text-2xl mt-2 text-center'>Your spam is empty</p>
                <p className='text-sm sm:text-base text-gray-400 text-center'>Files in spam won&apos;t appear anywhere else in Senin Box. Files are permanently removed after 30 days.</p>
            </div>
        </div>
    )
}
