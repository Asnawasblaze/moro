import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, Upload, UserPlus, Trash2, User, Users, Briefcase, Home, X, Check, Play, RotateCcw, Image, RefreshCw, Square, Clock, Mic, Volume2, Loader2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, CardContent } from '../components/ui/Card';
import { api } from '../services/api';
import { EnrolledFace } from '../types';

// Following the capture_faces.py pattern - 20 photos at 1 per second
const TOTAL_PHOTOS = 20;
const CAPTURE_INTERVAL_MS = 1000; // 1 second between captures (like capture_faces.py)

export const EnrollFaces = () => {
    const [enrolledFaces, setEnrolledFaces] = useState<EnrolledFace[]>([]);
    const [name, setName] = useState('');
    const [role, setRole] = useState<'Family' | 'Staff' | 'Guest'>('Guest');
    const [capturedImage, setCapturedImage] = useState<string | null>(null);
    const [allCapturedPhotos, setAllCapturedPhotos] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    // Camera modal state
    const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
    const [isCameraReady, setIsCameraReady] = useState(false);
    const [capturedPhotos, setCapturedPhotos] = useState<string[]>([]);

    const [isCapturing, setIsCapturing] = useState(false);
    const [captureComplete, setCaptureComplete] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isReloading, setIsReloading] = useState(false);
    const [countdown, setCountdown] = useState<number | null>(null);

    // Voice enrollment state (from moro_final/enroll_face.py pattern)
    const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
    const [voiceStep, setVoiceStep] = useState<'idle' | 'welcome' | 'listening' | 'capturing' | 'processing' | 'complete' | 'error'>('idle');
    const [voiceName, setVoiceName] = useState('');
    const [voiceLanguage, setVoiceLanguage] = useState('en');
    const [voiceMessage, setVoiceMessage] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);

    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const captureIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const capturedPhotosRef = useRef<string[]>([]);

    useEffect(() => {
        loadEnrolledFaces();
    }, []);

    // Cleanup camera on unmount
    useEffect(() => {
        return () => {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
            if (captureIntervalRef.current) {
                clearInterval(captureIntervalRef.current);
            }
        };
    }, []);

    const loadEnrolledFaces = async () => {
        try {
            const result = await api.listFaces();
            if (result.success) {
                setEnrolledFaces(result.faces);
            }
        } catch (error) {
            console.log('Failed to load faces');
        }
    };

    const openCameraModal = async () => {
        setIsCameraModalOpen(true);
        setCapturedPhotos([]);
        capturedPhotosRef.current = [];
        setIsCameraReady(false);
        setIsCapturing(false);
        setCaptureComplete(false);
        setCountdown(null);

        setTimeout(async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { width: 640, height: 480, facingMode: 'user' }
                });
                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.onloadedmetadata = () => {
                        setIsCameraReady(true);
                    };
                }
            } catch (error) {
                setMessage({ type: 'error', text: 'Could not access camera. Please STOP the main camera first (click "Stop Camera" on the dashboard), then try again. The webcam can only be used by one application at a time.' });
                setIsCameraModalOpen(false);
            }
        }, 100);
    };

    const stopCameraStream = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (captureIntervalRef.current) {
            clearInterval(captureIntervalRef.current);
            captureIntervalRef.current = null;
        }
    };

    const closeCameraModal = useCallback(() => {
        stopCameraStream();
        setIsCameraModalOpen(false);
        setIsCameraReady(false);
        setCapturedPhotos([]);
        capturedPhotosRef.current = [];
        setIsCapturing(false);
        setCaptureComplete(false);
        setCountdown(null);
    }, []);

    // Capture a single photo from video - returns the full frame (like capture_faces.py saves full color frame)
    const capturePhoto = (): string | null => {
        if (videoRef.current && canvasRef.current) {
            const canvas = canvasRef.current;
            const video = videoRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.drawImage(video, 0, 0);
                const imageData = canvas.toDataURL('image/jpeg', 0.9);
                return imageData;
            }
        }
        return null;
    };

    // Start auto-capture like capture_faces.py (1 image per second, 20 images total)
    const startAutoCapture = async () => {
        setIsCapturing(true);
        setCapturedPhotos([]);
        capturedPhotosRef.current = [];
        setCaptureComplete(false);

        // 3 second countdown before starting
        for (let i = 3; i >= 1; i--) {
            setCountdown(i);
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
        setCountdown(null);

        // Start interval-based capture (like capture_faces.py)
        let captureCount = 0;

        const captureLoop = () => {
            if (captureCount >= TOTAL_PHOTOS) {
                // All done
                if (captureIntervalRef.current) {
                    clearInterval(captureIntervalRef.current);
                    captureIntervalRef.current = null;
                }
                setIsCapturing(false);
                setCaptureComplete(true);
                setCapturedPhotos([...capturedPhotosRef.current]);
                return;
            }

            const photo = capturePhoto();
            if (photo) {
                capturedPhotosRef.current = [...capturedPhotosRef.current, photo];
                captureCount++;
                setCapturedPhotos([...capturedPhotosRef.current]);
            }
        };

        // Capture first photo immediately
        captureLoop();

        // Then capture every second
        captureIntervalRef.current = setInterval(() => {
            if (capturedPhotosRef.current.length >= TOTAL_PHOTOS) {
                if (captureIntervalRef.current) {
                    clearInterval(captureIntervalRef.current);
                    captureIntervalRef.current = null;
                }
                setIsCapturing(false);
                setCaptureComplete(true);
            } else {
                captureLoop();
            }
        }, CAPTURE_INTERVAL_MS);
    };

    const stopCapture = () => {
        if (captureIntervalRef.current) {
            clearInterval(captureIntervalRef.current);
            captureIntervalRef.current = null;
        }
        setIsCapturing(false);
        if (capturedPhotosRef.current.length > 0) {
            setCaptureComplete(true);
            setCapturedPhotos([...capturedPhotosRef.current]);
        }
    };

    const resetCapture = () => {
        if (captureIntervalRef.current) {
            clearInterval(captureIntervalRef.current);
            captureIntervalRef.current = null;
        }
        setIsCapturing(false);
        setCapturedPhotos([]);
        capturedPhotosRef.current = [];
        setCaptureComplete(false);
        setCountdown(null);
    };

    const confirmAndEnroll = async () => {
        if (capturedPhotos.length === 0) {
            setMessage({ type: 'error', text: 'No photos captured.' });
            return;
        }

        if (!name.trim()) {
            setMessage({ type: 'error', text: 'Please enter a name for this person.' });
            return;
        }

        setIsProcessing(true);

        try {
            // Use the batch enrollment API to save all 20 images in the person's folder
            const result = await api.enrollMultipleFaces(capturedPhotos, name.trim(), role);

            if (result.success) {
                setMessage({
                    type: 'success',
                    text: `Successfully enrolled ${result.name} as ${result.role} with ${result.image_count} photos!`
                });
                setCapturedImage(capturedPhotos[0]);
                setAllCapturedPhotos([...capturedPhotos]);

                // Reset form
                setName('');
                setRole('Guest');

                // Close modal and refresh list
                stopCameraStream();
                setIsCameraModalOpen(false);
                setCapturedPhotos([]);
                capturedPhotosRef.current = [];
                setIsCapturing(false);
                setCaptureComplete(false);
                setIsCameraReady(false);

                // Reload enrolled faces
                loadEnrolledFaces();

                // Clear the preview after a delay
                setTimeout(() => {
                    setCapturedImage(null);
                    setAllCapturedPhotos([]);
                }, 3000);
            } else {
                setMessage({ type: 'error', text: result.error || 'Failed to enroll face.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Failed to connect to server. Make sure the backend is running.' });
        }

        setIsProcessing(false);
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setCapturedImage(reader.result as string);
                setAllCapturedPhotos([reader.result as string]);
            };
            reader.readAsDataURL(file);
        }
    };

    const enrollFromUpload = async () => {
        if (!capturedImage || !name.trim()) {
            setMessage({ type: 'error', text: 'Please provide both an image and a name.' });
            return;
        }

        setLoading(true);
        try {
            const result = await api.enrollFace(capturedImage, name.trim(), role);
            if (result.success) {
                setMessage({ type: 'success', text: `Successfully enrolled ${result.name} as ${result.role}!` });
                setCapturedImage(null);
                setAllCapturedPhotos([]);
                setName('');
                setRole('Guest');
                loadEnrolledFaces();
            } else {
                setMessage({ type: 'error', text: result.error || 'Failed to enroll face.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Failed to connect to server. Make sure the backend is running.' });
        }
        setLoading(false);
    };

    const deleteFace = async (faceName: string) => {
        console.log('Delete button clicked for:', faceName);

        const confirmDelete = window.confirm(`Are you sure you want to delete ${faceName}?`);
        console.log('Confirm result:', confirmDelete);

        if (!confirmDelete) return;

        try {
            console.log('Calling API to delete:', faceName);
            const result = await api.deleteFace(faceName);
            console.log('Delete API result:', result);

            if (result.success) {
                setMessage({ type: 'success', text: `Deleted ${faceName} successfully.` });
                loadEnrolledFaces();
            } else {
                setMessage({ type: 'error', text: result.error || 'Failed to delete face.' });
            }
        } catch (error) {
            console.error('Delete face error:', error);
            setMessage({ type: 'error', text: 'Failed to delete face. Check console for details.' });
        }
    };

    const reloadFaceModel = async () => {
        setIsReloading(true);
        try {
            const result = await api.reloadFaceModel();
            if (result.success) {
                setMessage({
                    type: 'success',
                    text: `${result.message}. Model is ${result.is_trained ? 'ready for recognition' : 'not trained yet - add some faces first'}.`
                });
                loadEnrolledFaces();
            } else {
                setMessage({ type: 'error', text: result.error || 'Failed to reload model.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Failed to connect to server.' });
        }
        setIsReloading(false);
    };

    // ============================================
    // VOICE ENROLLMENT (from moro_final/enroll_face.py)
    // ============================================

    const openVoiceEnrollmentModal = async () => {
        setIsVoiceModalOpen(true);
        setVoiceStep('idle');
        setVoiceName('');
        setVoiceMessage('Click "Start Voice Enrollment" to begin the voice-guided process.');
        setCapturedPhotos([]);
        capturedPhotosRef.current = [];
        setIsCameraReady(false);

        // Start camera for voice enrollment too
        setTimeout(async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { width: 640, height: 480, facingMode: 'user' }
                });
                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.onloadedmetadata = () => {
                        setIsCameraReady(true);
                    };
                }
            } catch (error) {
                setMessage({ type: 'error', text: 'Could not access camera. Please STOP the main camera first (click "Stop Camera" on the dashboard), then try again. The webcam can only be used by one application at a time.' });
            }
        }, 100);
    };

    const closeVoiceModal = async () => {
        stopCameraStream();
        setIsVoiceModalOpen(false);
        setVoiceStep('idle');
        setVoiceName('');
        setVoiceMessage('');
        setCapturedPhotos([]);
        capturedPhotosRef.current = [];
        setIsListening(false);
        setIsSpeaking(false);
        await api.cancelVoiceEnrollment();
    };

    const startVoiceEnrollment = async () => {
        try {
            setVoiceStep('welcome');
            setIsSpeaking(true);
            setVoiceMessage('🔊 Speaking: "Welcome to enrollment. What is your name?"');

            // Call backend to speak welcome message and wait
            await api.startVoiceEnrollment();

            setIsSpeaking(false);
            setVoiceStep('listening');
            setIsListening(true);
            setVoiceMessage('🎤 Listening for your name... Please speak clearly.');

            // Listen for name
            const nameResult = await api.voiceGetName();

            setIsListening(false);

            if (nameResult.success && nameResult.name) {
                setVoiceName(nameResult.name);
                setVoiceLanguage(nameResult.language || 'en');
                setVoiceMessage(`✓ Name detected: "${nameResult.name}". Starting auto-capture...`);
                setName(nameResult.name); // Set the name in the main form too
                setVoiceStep('capturing');

                // Wait a moment then start auto-capture
                await new Promise(resolve => setTimeout(resolve, 2000));
                startVoiceAutoCapture();
            } else {
                // If no name detected, use a default
                const defaultName = `Guest_${Date.now()}`;
                setVoiceName(defaultName);
                setName(defaultName);
                setVoiceMessage(`No name detected. Using "${defaultName}". Starting auto-capture...`);
                setVoiceStep('capturing');

                await new Promise(resolve => setTimeout(resolve, 2000));
                startVoiceAutoCapture();
            }
        } catch (error) {
            setVoiceStep('error');
            setVoiceMessage('Error during voice enrollment. Please try again.');
            console.error('Voice enrollment error:', error);
        }
    };

    const startVoiceAutoCapture = async () => {
        setIsCapturing(true);
        setCapturedPhotos([]);
        capturedPhotosRef.current = [];
        setVoiceMessage(`📸 Capturing ${TOTAL_PHOTOS} photos... Look at the camera and move your head slowly.`);

        // Capture photos similar to the main auto-capture
        let captureCount = 0;

        const captureLoop = () => {
            if (captureCount >= TOTAL_PHOTOS) {
                if (captureIntervalRef.current) {
                    clearInterval(captureIntervalRef.current);
                    captureIntervalRef.current = null;
                }
                setIsCapturing(false);
                completeVoiceEnrollment();
                return;
            }

            const photo = capturePhoto();
            if (photo) {
                capturedPhotosRef.current = [...capturedPhotosRef.current, photo];
                captureCount++;
                setCapturedPhotos([...capturedPhotosRef.current]);
                setVoiceMessage(`📸 Captured ${captureCount}/${TOTAL_PHOTOS} photos...`);
            }
        };

        // Capture first photo immediately
        captureLoop();

        // Then capture every second
        captureIntervalRef.current = setInterval(() => {
            if (capturedPhotosRef.current.length >= TOTAL_PHOTOS) {
                if (captureIntervalRef.current) {
                    clearInterval(captureIntervalRef.current);
                    captureIntervalRef.current = null;
                }
                setIsCapturing(false);
                completeVoiceEnrollment();
            } else {
                captureLoop();
            }
        }, CAPTURE_INTERVAL_MS);
    };

    const completeVoiceEnrollment = async () => {
        setVoiceStep('processing');
        setVoiceMessage('⏳ Processing and enrolling face...');

        try {
            const photos = [...capturedPhotosRef.current];
            const enrollName = voiceName || name || `Guest_${Date.now()}`;

            const result = await api.enrollMultipleFaces(photos, enrollName, role);

            if (result.success) {
                setVoiceStep('complete');
                setVoiceMessage(`✅ Success! ${result.name} has been enrolled with ${result.image_count} photos.`);

                // Voice confirmation
                setIsSpeaking(true);
                await api.voiceConfirmEnrollment(result.name, true);
                setIsSpeaking(false);

                // Refresh the list
                loadEnrolledFaces();

                // Auto-close after a few seconds
                setTimeout(() => {
                    closeVoiceModal();
                    setName('');
                    setRole('Guest');
                }, 3000);
            } else {
                setVoiceStep('error');
                setVoiceMessage(`❌ Error: ${result.error || 'Failed to enroll face.'}`);

                // Voice error feedback
                await api.voiceConfirmEnrollment(voiceName, false, result.error);
            }
        } catch (error) {
            setVoiceStep('error');
            setVoiceMessage('❌ Failed to connect to server. Make sure the backend is running.');
        }
    };

    const getRoleIcon = (roleType: string) => {
        switch (roleType) {
            case 'Family': return <Home size={16} className="text-green-500" />;
            case 'Staff': return <Briefcase size={16} className="text-blue-500" />;
            default: return <User size={16} className="text-zinc-500" />;
        }
    };

    const totalCaptured = capturedPhotos.length;
    const progressPercent = Math.min(100, (totalCaptured / TOTAL_PHOTOS) * 100);
    const timeRemaining = Math.max(0, (TOTAL_PHOTOS - totalCaptured));

    return (
        <div className="p-6 max-w-6xl mx-auto space-y-8 animate-fade-in">
            <div>
                <h1 className="text-3xl font-bold text-zinc-900 dark:text-white flex items-center gap-3">
                    <UserPlus className="text-brand-500" /> Face Enrollment
                </h1>
                <p className="text-zinc-500 dark:text-zinc-400 mt-2">
                    Add known faces to enable recognition. Use auto-capture for {TOTAL_PHOTOS} photos, or try <span className="text-purple-500 font-medium">Voice Guided Enrollment</span> for hands-free setup with speech recognition.
                </p>
            </div>

            {/* Message Banner */}
            {message && (
                <div className={`p-4 rounded-lg flex items-center justify-between ${message.type === 'success' ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-900/30' : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/30'}`}>
                    <span>{message.text}</span>
                    <button onClick={() => setMessage(null)} className="text-current opacity-70 hover:opacity-100">&times;</button>
                </div>
            )}

            <div className="grid lg:grid-cols-2 gap-8">
                {/* Enrollment Form */}
                <Card>
                    <CardHeader>
                        <h2 className="text-lg font-semibold flex items-center gap-2">
                            <Camera size={20} className="text-brand-500" />
                            Capture or Upload Photo
                        </h2>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {/* Image Preview */}
                        <div className="relative aspect-video bg-zinc-100 dark:bg-zinc-800 rounded-xl overflow-hidden">
                            {capturedImage ? (
                                <>
                                    <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
                                    {allCapturedPhotos.length > 1 && (
                                        <div className="absolute top-2 right-2 bg-brand-500 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                                            <Image size={12} />
                                            {allCapturedPhotos.length} photos
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500">
                                    <User size={64} className="mb-4 opacity-30" />
                                    <p>No image captured</p>
                                    <p className="text-sm mt-1">Auto-capture takes {TOTAL_PHOTOS} photos</p>
                                </div>
                            )}
                        </div>

                        {/* Camera Controls */}
                        <div className="flex flex-col gap-3">
                            {!capturedImage && (
                                <>
                                    <div className="flex gap-3">
                                        <Button onClick={openCameraModal} className="flex-1">
                                            <Camera size={18} className="mr-2" /> Auto Capture ({TOTAL_PHOTOS} Photos)
                                        </Button>
                                        <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="flex-1">
                                            <Upload size={18} className="mr-2" /> Upload Photo
                                        </Button>
                                    </div>
                                    {/* Voice Enrollment Button - from moro_final/enroll_face.py */}
                                    <Button
                                        onClick={openVoiceEnrollmentModal}
                                        variant="outline"
                                        className="w-full bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 border-purple-300 dark:border-purple-700 hover:from-purple-100 hover:to-indigo-100 dark:hover:from-purple-900/30 dark:hover:to-indigo-900/30"
                                    >
                                        <Mic size={18} className="mr-2 text-purple-600 dark:text-purple-400" />
                                        <span className="text-purple-700 dark:text-purple-300">Voice Guided Enrollment</span>
                                    </Button>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*"
                                        onChange={handleFileUpload}
                                        className="hidden"
                                    />
                                </>
                            )}
                            {capturedImage && (
                                <Button variant="outline" onClick={() => { setCapturedImage(null); setAllCapturedPhotos([]); }} className="w-full">
                                    Clear & Retake
                                </Button>
                            )}
                        </div>

                        {/* Name & Role Input */}
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                                    Person's Name
                                </label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Enter name..."
                                    className="w-full px-4 py-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                                    Role
                                </label>
                                <div className="grid grid-cols-3 gap-3">
                                    {(['Family', 'Staff', 'Guest'] as const).map((r) => (
                                        <button
                                            key={r}
                                            onClick={() => setRole(r)}
                                            className={`p-3 rounded-lg border text-sm font-medium transition-all flex items-center justify-center gap-2
                        ${role === r
                                                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400'
                                                    : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-600'
                                                }`}
                                        >
                                            {getRoleIcon(r)} {r}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Enroll Button - Only for single image upload */}
                        {capturedImage && allCapturedPhotos.length === 1 && (
                            <Button
                                onClick={enrollFromUpload}
                                isLoading={loading}
                                disabled={!capturedImage || !name.trim()}
                                className="w-full"
                                size="lg"
                            >
                                <UserPlus size={20} className="mr-2" /> Enroll Face
                            </Button>
                        )}
                    </CardContent>
                </Card>

                {/* Enrolled Faces List */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between w-full">
                            <h2 className="text-lg font-semibold flex items-center gap-2">
                                <Users size={20} className="text-brand-500" />
                                Known Faces ({enrolledFaces.length})
                            </h2>
                            <button
                                onClick={reloadFaceModel}
                                disabled={isReloading}
                                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/20 hover:bg-brand-100 dark:hover:bg-brand-900/30 rounded-lg transition-all disabled:opacity-50"
                                title="Reload face recognition model"
                            >
                                <RefreshCw size={16} className={isReloading ? 'animate-spin' : ''} />
                                {isReloading ? 'Reloading...' : 'Refresh Model'}
                            </button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {enrolledFaces.length === 0 ? (
                            <div className="text-center py-12 text-zinc-500">
                                <User size={48} className="mx-auto mb-4 opacity-30" />
                                <p>No faces enrolled yet.</p>
                                <p className="text-sm">Add your first face to get started.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-4 max-h-[600px] overflow-y-auto">
                                {enrolledFaces.map((face) => (
                                    <div key={face.name} className="group relative rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700 hover:border-brand-500/50 transition-all">
                                        <img
                                            src={face.thumbnail}
                                            alt={face.name}
                                            className="w-full aspect-square object-cover"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                                        <div className="absolute bottom-0 left-0 right-0 p-3">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="font-semibold text-white">{face.name}</p>
                                                    <p className="text-xs text-zinc-300 flex items-center gap-1">
                                                        {getRoleIcon(face.role)} {face.role}
                                                        {(face as any).image_count > 1 && (
                                                            <span className="ml-1 opacity-70">• {(face as any).image_count} imgs</span>
                                                        )}
                                                    </p>
                                                </div>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        e.preventDefault();
                                                        deleteFace(face.name);
                                                    }}
                                                    className="p-2 bg-red-500/80 hover:bg-red-600 rounded-lg text-white transition-all cursor-pointer z-10"
                                                    type="button"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Camera Modal - Auto Capture Mode (like capture_faces.py) */}
            {isCameraModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl w-full max-w-5xl mx-4 overflow-hidden border border-zinc-200 dark:border-zinc-700">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-700">
                            <h3 className="text-xl font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
                                <Camera className="text-brand-500" /> Auto Face Capture ({TOTAL_PHOTOS} Photos)
                            </h3>
                            <button
                                onClick={closeCameraModal}
                                className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                            >
                                <X size={20} className="text-zinc-500" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6">
                            <div className="grid lg:grid-cols-3 gap-6">
                                {/* Live Camera Feed */}
                                <div className="lg:col-span-2 space-y-4">
                                    <div className="relative aspect-video bg-zinc-900 rounded-xl overflow-hidden">
                                        <video
                                            ref={videoRef}
                                            autoPlay
                                            playsInline
                                            muted
                                            className="w-full h-full object-cover scale-x-[-1]"
                                        />
                                        {!isCameraReady && (
                                            <div className="absolute inset-0 flex items-center justify-center bg-zinc-900">
                                                <div className="flex flex-col items-center gap-3">
                                                    <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
                                                    <p className="text-zinc-400">Starting camera...</p>
                                                </div>
                                            </div>
                                        )}

                                        {/* Countdown Overlay */}
                                        {countdown !== null && (
                                            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                                                <div className="text-center">
                                                    <div className="text-8xl font-bold text-white animate-pulse">{countdown}</div>
                                                    <p className="text-xl text-white mt-4">Get Ready!</p>
                                                    <p className="text-lg text-brand-400 mt-2">Look at the camera and stay still</p>
                                                </div>
                                            </div>
                                        )}

                                        {/* Capturing Indicator */}
                                        {isCapturing && countdown === null && (
                                            <div className="absolute top-4 left-4 right-4">
                                                <div className="bg-black/70 backdrop-blur-sm rounded-xl p-4 text-center">
                                                    <div className="flex items-center justify-center gap-3 mb-2">
                                                        <div className="w-4 h-4 bg-red-500 rounded-full animate-pulse" />
                                                        <span className="text-2xl font-bold text-white">Recording</span>
                                                    </div>
                                                    <p className="text-lg text-zinc-300">
                                                        Capturing {totalCaptured}/{TOTAL_PHOTOS} photos • ~{timeRemaining}s remaining
                                                    </p>
                                                    <p className="text-sm text-brand-400 mt-1">
                                                        Move your head slowly - look straight, left, right, up, down
                                                    </p>
                                                </div>
                                            </div>
                                        )}

                                        {/* Completion Overlay */}
                                        {captureComplete && (
                                            <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                                                <div className="text-center">
                                                    <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                                                        <Check size={40} className="text-white" />
                                                    </div>
                                                    <p className="text-2xl font-bold text-white">Capture Complete!</p>
                                                    <p className="text-zinc-300 mt-2">{totalCaptured} photos captured</p>
                                                </div>
                                            </div>
                                        )}

                                        <canvas ref={canvasRef} className="hidden" />
                                    </div>

                                    {/* Progress Bar */}
                                    {(isCapturing || captureComplete) && (
                                        <div className="space-y-2">
                                            <div className="flex justify-between text-sm">
                                                <span className="text-zinc-600 dark:text-zinc-400">Progress</span>
                                                <span className="text-brand-500 font-semibold">{totalCaptured} / {TOTAL_PHOTOS} photos</span>
                                            </div>
                                            <div className="h-3 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-gradient-to-r from-brand-500 to-brand-400 transition-all duration-300"
                                                    style={{ width: `${progressPercent}%` }}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Name Input in Modal */}
                                    {captureComplete && (
                                        <div className="space-y-4 p-4 bg-zinc-100 dark:bg-zinc-800 rounded-xl">
                                            <div>
                                                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                                                    Person's Name *
                                                </label>
                                                <input
                                                    type="text"
                                                    value={name}
                                                    onChange={(e) => setName(e.target.value)}
                                                    placeholder="Enter name to enroll..."
                                                    className="w-full px-4 py-3 rounded-lg border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all"
                                                    autoFocus
                                                />
                                            </div>
                                            <div className="grid grid-cols-3 gap-2">
                                                {(['Family', 'Staff', 'Guest'] as const).map((r) => (
                                                    <button
                                                        key={r}
                                                        onClick={() => setRole(r)}
                                                        className={`p-2 rounded-lg border text-sm font-medium transition-all flex items-center justify-center gap-1
                                                            ${role === r
                                                                ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400'
                                                                : 'border-zinc-200 dark:border-zinc-600 text-zinc-600 dark:text-zinc-400'
                                                            }`}
                                                    >
                                                        {getRoleIcon(r)} {r}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Controls */}
                                    {!isCapturing && !captureComplete && isCameraReady && (
                                        <Button
                                            onClick={startAutoCapture}
                                            className="w-full"
                                            size="lg"
                                        >
                                            <Play size={20} className="mr-2" /> Start Auto Capture ({TOTAL_PHOTOS} Photos)
                                        </Button>
                                    )}

                                    {isCapturing && countdown === null && (
                                        <Button
                                            onClick={stopCapture}
                                            variant="outline"
                                            className="w-full"
                                        >
                                            <Square size={18} className="mr-2" /> Stop Capture ({totalCaptured} saved)
                                        </Button>
                                    )}

                                    {captureComplete && (
                                        <Button
                                            onClick={resetCapture}
                                            variant="outline"
                                            className="w-full"
                                        >
                                            <RotateCcw size={18} className="mr-2" /> Retake Photos
                                        </Button>
                                    )}
                                </div>

                                {/* Instructions & Preview */}
                                <div className="space-y-4">
                                    <h4 className="font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
                                        <Clock size={18} className="text-brand-500" />
                                        Auto Capture Instructions
                                    </h4>

                                    <div className="bg-zinc-100 dark:bg-zinc-800 rounded-xl p-4 space-y-3">
                                        <p className="text-sm text-zinc-600 dark:text-zinc-400">
                                            This will automatically capture {TOTAL_PHOTOS} photos at 1 photo per second.
                                        </p>
                                        <div className="space-y-2 text-sm">
                                            <div className="flex items-start gap-2">
                                                <span className="text-brand-500 font-bold">1.</span>
                                                <span className="text-zinc-700 dark:text-zinc-300">Face the camera directly</span>
                                            </div>
                                            <div className="flex items-start gap-2">
                                                <span className="text-brand-500 font-bold">2.</span>
                                                <span className="text-zinc-700 dark:text-zinc-300">Slowly move your head - left, right, up, down</span>
                                            </div>
                                            <div className="flex items-start gap-2">
                                                <span className="text-brand-500 font-bold">3.</span>
                                                <span className="text-zinc-700 dark:text-zinc-300">Ensure good lighting on your face</span>
                                            </div>
                                            <div className="flex items-start gap-2">
                                                <span className="text-brand-500 font-bold">4.</span>
                                                <span className="text-zinc-700 dark:text-zinc-300">Photos are captured automatically</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Captured Photos Preview */}
                                    {capturedPhotos.length > 0 && (
                                        <div className="mt-4">
                                            <h4 className="font-medium text-zinc-900 dark:text-white mb-3 flex items-center justify-between">
                                                <span>Captured</span>
                                                <span className="text-sm text-zinc-500">{capturedPhotos.length}/{TOTAL_PHOTOS}</span>
                                            </h4>
                                            <div className="grid grid-cols-5 gap-1 max-h-[300px] overflow-y-auto">
                                                {capturedPhotos.map((photo, index) => (
                                                    <div
                                                        key={index}
                                                        className="aspect-square rounded-lg overflow-hidden border-2 border-green-500"
                                                    >
                                                        <img src={photo} alt={`Capture ${index + 1}`} className="w-full h-full object-cover" />
                                                    </div>
                                                ))}
                                                {/* Placeholder for remaining */}
                                                {Array.from({ length: Math.min(TOTAL_PHOTOS - capturedPhotos.length, 10) }).map((_, index) => (
                                                    <div
                                                        key={`empty-${index}`}
                                                        className="aspect-square rounded-lg border-2 border-dashed border-zinc-300 dark:border-zinc-600"
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex items-center justify-between p-4 border-t border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50">
                            <p className="text-sm text-zinc-500">
                                {captureComplete
                                    ? name.trim() ? 'Ready to enroll!' : 'Enter a name to complete enrollment'
                                    : isCapturing
                                        ? `Auto-capturing ${TOTAL_PHOTOS} photos - move your head slowly`
                                        : `Click "Start Auto Capture" to capture ${TOTAL_PHOTOS} photos automatically`}
                            </p>
                            <div className="flex gap-3">
                                <Button variant="outline" onClick={closeCameraModal}>
                                    Cancel
                                </Button>
                                {captureComplete && (
                                    <Button
                                        onClick={confirmAndEnroll}
                                        disabled={!name.trim() || isProcessing}
                                        isLoading={isProcessing}
                                    >
                                        <UserPlus size={18} className="mr-2" /> Enroll {name || 'Person'}
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Voice Enrollment Modal (from moro_final/enroll_face.py) */}
            {isVoiceModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl w-full max-w-4xl mx-4 overflow-hidden border border-purple-200 dark:border-purple-700">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-4 border-b border-purple-200 dark:border-purple-700 bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/30 dark:to-indigo-900/30">
                            <h3 className="text-xl font-semibold text-purple-900 dark:text-purple-100 flex items-center gap-2">
                                <Mic className="text-purple-500" /> Voice Guided Enrollment
                            </h3>
                            <button
                                onClick={closeVoiceModal}
                                className="p-2 hover:bg-purple-100 dark:hover:bg-purple-800/50 rounded-lg transition-colors"
                            >
                                <X size={20} className="text-purple-500" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6">
                            <div className="grid lg:grid-cols-2 gap-6">
                                {/* Live Camera Feed */}
                                <div className="space-y-4">
                                    <div className="relative aspect-video bg-zinc-900 rounded-xl overflow-hidden">
                                        <video
                                            ref={videoRef}
                                            autoPlay
                                            playsInline
                                            muted
                                            className="w-full h-full object-cover scale-x-[-1]"
                                        />
                                        {!isCameraReady && (
                                            <div className="absolute inset-0 flex items-center justify-center bg-zinc-900">
                                                <div className="flex flex-col items-center gap-3">
                                                    <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
                                                    <p className="text-zinc-400">Starting camera...</p>
                                                </div>
                                            </div>
                                        )}

                                        {/* Voice Status Overlay */}
                                        {voiceStep !== 'idle' && (
                                            <div className="absolute top-4 left-4 right-4">
                                                <div className="bg-black/70 backdrop-blur-sm rounded-xl p-4">
                                                    <div className="flex items-center gap-3 mb-2">
                                                        {isSpeaking && (
                                                            <>
                                                                <Volume2 className="w-6 h-6 text-purple-400 animate-pulse" />
                                                                <span className="text-lg font-bold text-purple-300">Speaking...</span>
                                                            </>
                                                        )}
                                                        {isListening && (
                                                            <>
                                                                <Mic className="w-6 h-6 text-red-400 animate-pulse" />
                                                                <span className="text-lg font-bold text-red-300">Listening...</span>
                                                            </>
                                                        )}
                                                        {isCapturing && (
                                                            <>
                                                                <Camera className="w-6 h-6 text-green-400 animate-pulse" />
                                                                <span className="text-lg font-bold text-green-300">Capturing...</span>
                                                            </>
                                                        )}
                                                        {voiceStep === 'processing' && (
                                                            <>
                                                                <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
                                                                <span className="text-lg font-bold text-blue-300">Processing...</span>
                                                            </>
                                                        )}
                                                        {voiceStep === 'complete' && (
                                                            <>
                                                                <Check className="w-6 h-6 text-green-400" />
                                                                <span className="text-lg font-bold text-green-300">Complete!</span>
                                                            </>
                                                        )}
                                                        {voiceStep === 'error' && (
                                                            <>
                                                                <X className="w-6 h-6 text-red-400" />
                                                                <span className="text-lg font-bold text-red-300">Error</span>
                                                            </>
                                                        )}
                                                    </div>
                                                    {voiceName && (
                                                        <p className="text-white text-sm">Name: <span className="font-semibold text-purple-300">{voiceName}</span></p>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {/* Capture Progress */}
                                        {isCapturing && capturedPhotos.length > 0 && (
                                            <div className="absolute bottom-4 left-4 right-4">
                                                <div className="bg-black/70 backdrop-blur-sm rounded-lg p-3">
                                                    <div className="flex justify-between text-sm mb-1">
                                                        <span className="text-zinc-300">Captured</span>
                                                        <span className="text-green-400 font-semibold">{capturedPhotos.length}/{TOTAL_PHOTOS}</span>
                                                    </div>
                                                    <div className="h-2 bg-zinc-700 rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 transition-all duration-300"
                                                            style={{ width: `${(capturedPhotos.length / TOTAL_PHOTOS) * 100}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        <canvas ref={canvasRef} className="hidden" />
                                    </div>
                                </div>

                                {/* Instructions & Status */}
                                <div className="space-y-4">
                                    {/* Status Message */}
                                    <div className={`p-4 rounded-xl ${voiceStep === 'complete'
                                        ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                                        : voiceStep === 'error'
                                            ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                                            : 'bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800'
                                        }`}>
                                        <p className={`text-lg ${voiceStep === 'complete'
                                            ? 'text-green-700 dark:text-green-300'
                                            : voiceStep === 'error'
                                                ? 'text-red-700 dark:text-red-300'
                                                : 'text-purple-700 dark:text-purple-300'
                                            }`}>
                                            {voiceMessage}
                                        </p>
                                    </div>

                                    {/* Instructions */}
                                    <div className="bg-zinc-100 dark:bg-zinc-800 rounded-xl p-4">
                                        <h4 className="font-semibold text-zinc-900 dark:text-white mb-3 flex items-center gap-2">
                                            <Mic size={18} className="text-purple-500" />
                                            Voice Enrollment Process
                                        </h4>
                                        <div className="space-y-2 text-sm">
                                            <div className={`flex items-start gap-2 ${voiceStep === 'welcome' ? 'text-purple-600 dark:text-purple-400 font-medium' : 'text-zinc-600 dark:text-zinc-400'}`}>
                                                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${voiceStep === 'welcome' ? 'bg-purple-500 text-white' : 'bg-zinc-300 dark:bg-zinc-600 text-zinc-600 dark:text-zinc-300'}`}>1</span>
                                                <span>System speaks: "Welcome to enrollment. What is your name?"</span>
                                            </div>
                                            <div className={`flex items-start gap-2 ${voiceStep === 'listening' ? 'text-purple-600 dark:text-purple-400 font-medium' : 'text-zinc-600 dark:text-zinc-400'}`}>
                                                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${voiceStep === 'listening' ? 'bg-purple-500 text-white' : 'bg-zinc-300 dark:bg-zinc-600 text-zinc-600 dark:text-zinc-300'}`}>2</span>
                                                <span>You say your name clearly</span>
                                            </div>
                                            <div className={`flex items-start gap-2 ${voiceStep === 'capturing' ? 'text-purple-600 dark:text-purple-400 font-medium' : 'text-zinc-600 dark:text-zinc-400'}`}>
                                                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${voiceStep === 'capturing' ? 'bg-purple-500 text-white' : 'bg-zinc-300 dark:bg-zinc-600 text-zinc-600 dark:text-zinc-300'}`}>3</span>
                                                <span>System captures {TOTAL_PHOTOS} photos of your face</span>
                                            </div>
                                            <div className={`flex items-start gap-2 ${voiceStep === 'complete' ? 'text-green-600 dark:text-green-400 font-medium' : 'text-zinc-600 dark:text-zinc-400'}`}>
                                                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${voiceStep === 'complete' ? 'bg-green-500 text-white' : 'bg-zinc-300 dark:bg-zinc-600 text-zinc-600 dark:text-zinc-300'}`}>4</span>
                                                <span>System confirms: "Success. [Name] has been added."</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Role Selection */}
                                    {voiceStep === 'idle' && (
                                        <div className="space-y-2">
                                            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                                                Select Role (optional)
                                            </label>
                                            <div className="grid grid-cols-3 gap-2">
                                                {(['Family', 'Staff', 'Guest'] as const).map((r) => (
                                                    <button
                                                        key={r}
                                                        onClick={() => setRole(r)}
                                                        className={`p-2 rounded-lg border text-sm font-medium transition-all flex items-center justify-center gap-1
                                                            ${role === r
                                                                ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400'
                                                                : 'border-zinc-200 dark:border-zinc-600 text-zinc-600 dark:text-zinc-400'
                                                            }`}
                                                    >
                                                        {getRoleIcon(r)} {r}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Captured Photos Preview */}
                                    {capturedPhotos.length > 0 && (
                                        <div>
                                            <h4 className="font-medium text-zinc-900 dark:text-white mb-2 flex items-center justify-between">
                                                <span>Captured Photos</span>
                                                <span className="text-sm text-zinc-500">{capturedPhotos.length}/{TOTAL_PHOTOS}</span>
                                            </h4>
                                            <div className="grid grid-cols-6 gap-1 max-h-32 overflow-y-auto">
                                                {capturedPhotos.slice(-12).map((photo, index) => (
                                                    <div key={index} className="aspect-square rounded overflow-hidden border border-green-500">
                                                        <img src={photo} alt={`Capture ${index + 1}`} className="w-full h-full object-cover" />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex items-center justify-between p-4 border-t border-purple-200 dark:border-purple-700 bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20">
                            <p className="text-sm text-purple-600 dark:text-purple-300">
                                {voiceStep === 'idle'
                                    ? 'Click "Start Voice Enrollment" to begin'
                                    : voiceStep === 'complete'
                                        ? 'Enrollment successful!'
                                        : 'Follow the voice instructions...'}
                            </p>
                            <div className="flex gap-3">
                                <Button variant="outline" onClick={closeVoiceModal}>
                                    {voiceStep === 'complete' ? 'Close' : 'Cancel'}
                                </Button>
                                {voiceStep === 'idle' && isCameraReady && (
                                    <Button
                                        onClick={startVoiceEnrollment}
                                        className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700"
                                    >
                                        <Mic size={18} className="mr-2" /> Start Voice Enrollment
                                    </Button>
                                )}
                                {voiceStep === 'error' && (
                                    <Button
                                        onClick={() => {
                                            setVoiceStep('idle');
                                            setVoiceMessage('Click "Start Voice Enrollment" to try again.');
                                            setCapturedPhotos([]);
                                            capturedPhotosRef.current = [];
                                        }}
                                        variant="outline"
                                        className="border-purple-500 text-purple-600"
                                    >
                                        <RotateCcw size={18} className="mr-2" /> Try Again
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
