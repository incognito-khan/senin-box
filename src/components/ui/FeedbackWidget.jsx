"use client";

import React, { useState, useEffect } from 'react';
import { ThumbsUp, ThumbsDown, MessageSquare, X, Send, ChevronRight } from 'lucide-react';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { authService } from '@/lib/authService';

export default function FeedbackWidget() {
  const dispatch = useAppDispatch();
  const { isAuthenticated, token } = useAppSelector((state) => state.auth);
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState('initial'); // initial, feedback_msg, complain_category, complain_env, complain_platform, complain_msg
  const [type, setType] = useState(null); // 'feedback' or 'complain'
  const [category, setCategory] = useState(null);
  const [environment, setEnvironment] = useState(null);
  const [platform, setPlatform] = useState(null);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If not authenticated, don't show the widget
  if (!isAuthenticated) return null;

  const resetState = () => {
    setStep('initial');
    setType(null);
    setCategory(null);
    setEnvironment(null);
    setPlatform(null);
    setMessage('');
  };

  const handleClose = () => {
    setIsOpen(false);
    setTimeout(resetState, 300); // Reset after animation
  };

  const handleSubmit = async () => {
    if (!message.trim()) {
      dispatch(showToast({ message: 'Please enter your message', type: 'error' }));
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        type,
        message,
        ...(category && { category }),
        ...(environment && { environment }),
        ...(platform && { platform }),
      };

      await authService.submitFeedback(payload);

      dispatch(showToast({
        message: type === 'feedback' 
          ? 'Thank you for your feedback!' 
          : 'Your complain has been submitted. Your query will be resolved within 48 hours.',
        type: 'success'
      }));
      handleClose();
    } catch (error) {
      console.error('Error submitting feedback:', error);
      dispatch(showToast({ message: 'Failed to submit. Please try again.', type: 'error' }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderContent = () => {
    switch (step) {
      case 'initial':
        return (
          <div className="flex flex-col gap-4">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">How is your experience?</h3>
            <div className="flex justify-center gap-6">
              <button
                onClick={() => {
                  setType('feedback');
                  setStep('feedback_msg');
                }}
                className="flex flex-col items-center gap-2 p-4 rounded-xl hover:bg-green-50 dark:hover:bg-green-900/20 text-green-600 transition-colors"
              >
                <div className="p-3 bg-green-100 dark:bg-green-900/40 rounded-full">
                  <ThumbsUp className="w-8 h-8" />
                </div>
                <span className="font-medium">Good</span>
              </button>
              <button
                onClick={() => {
                  setType('complain');
                  setStep('complain_category');
                }}
                className="flex flex-col items-center gap-2 p-4 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 transition-colors"
              >
                <div className="p-3 bg-red-100 dark:bg-red-900/40 rounded-full">
                  <ThumbsDown className="w-8 h-8" />
                </div>
                <span className="font-medium">Bad</span>
              </button>
            </div>
          </div>
        );

      case 'complain_category':
        return (
          <div className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">What is the issue about?</h3>
            {['bug', 'enhancement', 'feature', 'contact'].map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setCategory(cat);
                  if (cat === 'contact') {
                    setStep('complain_msg');
                  } else {
                    setStep('complain_env');
                  }
                }}
                className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left capitalize text-gray-800 dark:text-gray-200"
              >
                <span>{cat}</span>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </button>
            ))}
          </div>
        );

      case 'complain_env':
        return (
          <div className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">Where did you find this?</h3>
            {['mobile', 'web', 'desktop'].map((env) => (
              <button
                key={env}
                onClick={() => {
                  setEnvironment(env);
                  if (env === 'web') {
                    setStep('complain_msg');
                  } else {
                    setStep('complain_platform');
                  }
                }}
                className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left capitalize text-gray-800 dark:text-gray-200"
              >
                <span>{env === 'desktop' ? 'Desktop App' : env}</span>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </button>
            ))}
          </div>
        );

      case 'complain_platform':
        return (
          <div className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">Which platform?</h3>
            {(environment === 'mobile' ? ['android', 'ios'] : ['windows', 'mac', 'linux']).map((plat) => (
              <button
                key={plat}
                onClick={() => {
                  setPlatform(plat);
                  setStep('complain_msg');
                }}
                className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left capitalize text-gray-800 dark:text-gray-200"
              >
                <span>{plat === 'ios' ? 'iOS' : plat === 'mac' ? 'MAC' : plat}</span>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </button>
            ))}
          </div>
        );

      case 'feedback_msg':
      case 'complain_msg':
        return (
          <div className="flex flex-col gap-4">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
              {type === 'feedback' ? 'Tell us more about your experience' : 'Please describe the issue or query'}
            </h3>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type your message here..."
              className="w-full h-32 p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-teal-500 outline-none resize-none"
            />
            <button
              onClick={handleSubmit}
              disabled={isSubmitting || !message.trim()}
              className="flex items-center justify-center gap-2 w-full py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Submitting...' : 'Submit'}
              {!isSubmitting && <Send className="w-4 h-4" />}
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-24 right-6 z-[10000] p-4 bg-teal-600 hover:bg-teal-700 text-white rounded-full shadow-lg transition-transform hover:scale-105 flex items-center justify-center ${isOpen ? 'scale-0' : 'scale-100'}`}
        aria-label="Feedback"
      >
        <MessageSquare className="w-6 h-6" />
      </button>

      {/* Modal/Popover overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-[10000] flex items-end sm:items-center justify-center sm:p-4 bg-black/20 backdrop-blur-sm sm:bg-black/40">
          {/* Modal Content */}
          <div className="w-full sm:max-w-md bg-white dark:bg-gray-800 rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden transform transition-all animate-in slide-in-from-bottom-4 sm:slide-in-from-bottom-8 duration-300">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-gray-700">
              <h2 className="font-semibold text-gray-800 dark:text-gray-200">
                {step !== 'initial' ? (
                  <button 
                    onClick={() => {
                      if (step === 'feedback_msg') setStep('initial');
                      if (step === 'complain_category') setStep('initial');
                      if (step === 'complain_env') setStep('complain_category');
                      if (step === 'complain_platform') setStep('complain_env');
                      if (step === 'complain_msg' && category === 'contact') setStep('complain_category');
                      if (step === 'complain_msg' && environment === 'web') setStep('complain_env');
                      if (step === 'complain_msg' && environment !== 'web' && category !== 'contact') setStep('complain_platform');
                    }}
                    className="text-teal-600 hover:underline text-sm font-medium mr-2"
                  >
                    Back
                  </button>
                ) : 'Feedback'}
              </h2>
              <button
                onClick={handleClose}
                className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {/* Body */}
            <div className="p-6">
              {renderContent()}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
