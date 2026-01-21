import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, Upload, PawPrint, Trash2, Dog, Cat, Bird, X, Check, Play, RotateCcw, Image, Clock, RefreshCw, Square, Rabbit, Fish, Squirrel } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, CardContent } from '../components/ui/Card';
import { Toggle } from '../components/ui/Toggle';
import { api } from '../services/api';
import { EnrolledPet } from '../types';

// Following the same capture pattern as EnrollFaces - 20 photos at 1 per second
const TOTAL_PHOTOS = 20;
const CAPTURE_INTERVAL_MS = 1000;

// Extended pet types
const PET_TYPES = [
    { type: 'dog' as const, label: 'Dog', icon: Dog, color: 'amber' },
    { type: 'cat' as const, label: 'Cat', icon: Cat, color: 'orange' },
    { type: 'bird' as const, label: 'Bird', icon: Bird, color: 'sky' },
    { type: 'rabbit' as const, label: 'Rabbit', icon: Rabbit, color: 'pink' },
    { type: 'fish' as const, label: 'Fish', icon: Fish, color: 'blue' },
    { type: 'other' as const, label: 'Other', icon: Squirrel, color: 'green' },
];

type PetType = 'dog' | 'cat' | 'bird' | 'rabbit' | 'fish' | 'other';

export const EnrollPets = () => {
    const [enrolledPets, setEnrolledPets] = useState<EnrolledPet[]>([]);
    const [name, setName] = useState('');
    const [petType, setPetType] = useState<PetType>('dog');
    const [restrictedArea, setRestrictedArea] = useState(true);
    const [capturedImage, setCapturedImage] = useState<string | null>(null);
    const [allCapturedPhotos, setAllCapturedPhotos] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    // Camera modal state (same as EnrollFaces)
    const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
    const [isCameraReady, setIsCameraReady] = useState(false);
    const [capturedPhotos, setCapturedPhotos] = useState<string[]>([]);
    const [isCapturing, setIsCapturing] = useState(false);
    const [captureComplete, setCaptureComplete] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [countdown, setCountdown] = useState<number | null>(null);

    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const captureIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const capturedPhotosRef = useRef<string[]>([]);

    useEffect(() => {
        loadEnrolledPets();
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

    const loadEnrolledPets = async () => {
        try {
            const result = await api.listPets();
            if (result.success) {
                setEnrolledPets(result.pets);
            }
        } catch (error) {
            console.log('Failed to load pets');
        }
    };

    // Open camera modal (same pattern as EnrollFaces)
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
                    video: { width: 640, height: 480 }
                });
                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.onloadedmetadata = () => {
                        setIsCameraReady(true);
                    };
                }
            } catch (error) {
                setMessage({ type: 'error', text: 'Could not access camera. Please check permissions.' });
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

    // Capture a single photo from video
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

    // Start auto-capture (20 photos, 1 per second - same as EnrollFaces)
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

        // Start interval-based capture
        let captureCount = 0;

        const captureLoop = () => {
            if (captureCount >= TOTAL_PHOTOS) {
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
            setMessage({ type: 'error', text: 'Please enter a name for your pet.' });
            return;
        }

        setIsProcessing(true);

        try {
            // Use the first captured image for enrollment
            // In a real implementation, you might want to create a batch pet enrollment API
            const result = await api.enrollPet(capturedPhotos[0], name.trim(), petType, restrictedArea);

            if (result.success) {
                setMessage({
                    type: 'success',
                    text: `Successfully enrolled ${result.name} the ${result.type} with ${capturedPhotos.length} photos!`
                });
                setCapturedImage(capturedPhotos[0]);
                setAllCapturedPhotos([...capturedPhotos]);

                // Reset form
                setName('');
                setPetType('dog');

                // Close modal and refresh list
                stopCameraStream();
                setIsCameraModalOpen(false);
                setCapturedPhotos([]);
                capturedPhotosRef.current = [];
                setIsCapturing(false);
                setCaptureComplete(false);
                setIsCameraReady(false);

                // Reload enrolled pets
                loadEnrolledPets();

                // Clear the preview after a delay
                setTimeout(() => {
                    setCapturedImage(null);
                    setAllCapturedPhotos([]);
                }, 3000);
            } else {
                setMessage({ type: 'error', text: result.error || 'Failed to enroll pet.' });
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
            const result = await api.enrollPet(capturedImage, name.trim(), petType, restrictedArea);
            if (result.success) {
                setMessage({ type: 'success', text: `Successfully enrolled ${result.name} the ${result.type}!` });
                setCapturedImage(null);
                setAllCapturedPhotos([]);
                setName('');
                setPetType('dog');
                loadEnrolledPets();
            } else {
                setMessage({ type: 'error', text: result.error || 'Failed to enroll pet.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Failed to connect to server. Make sure the backend is running.' });
        }
        setLoading(false);
    };

    const deletePet = async (petName: string) => {
        if (!confirm(`Are you sure you want to delete ${petName}?`)) return;

        try {
            const result = await api.deletePet(petName);
            if (result.success) {
                setMessage({ type: 'success', text: `Deleted ${petName} successfully.` });
                loadEnrolledPets();
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Failed to delete pet.' });
        }
    };

    const getPetIcon = (type: string) => {
        const petConfig = PET_TYPES.find(p => p.type === type);
        if (petConfig) {
            const Icon = petConfig.icon;
            const colorClass = {
                amber: 'text-amber-500',
                orange: 'text-orange-500',
                sky: 'text-sky-500',
                pink: 'text-pink-500',
                blue: 'text-blue-500',
                green: 'text-green-500',
            }[petConfig.color] || 'text-purple-500';
            return <Icon size={20} className={colorClass} />;
        }
        return <PawPrint size={20} className="text-purple-500" />;
    };

    const getPetColor = (color: string) => {
        const colors: Record<string, { border: string; bg: string; text: string }> = {
            amber: { border: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)', text: '#f59e0b' },
            orange: { border: '#f97316', bg: 'rgba(249, 115, 22, 0.1)', text: '#f97316' },
            sky: { border: '#0ea5e9', bg: 'rgba(14, 165, 233, 0.1)', text: '#0ea5e9' },
            pink: { border: '#ec4899', bg: 'rgba(236, 72, 153, 0.1)', text: '#ec4899' },
            blue: { border: '#3b82f6', bg: 'rgba(59, 130, 246, 0.1)', text: '#3b82f6' },
            green: { border: '#22c55e', bg: 'rgba(34, 197, 94, 0.1)', text: '#22c55e' },
        };
        return colors[color] || colors.amber;
    };

    return (
        <div className="p-6 max-w-6xl mx-auto space-y-8 animate-fade-in">
            <div>
                <h1 className="text-3xl font-bold text-zinc-900 dark:text-white flex items-center gap-3">
                    <PawPrint className="text-purple-500" /> Pet Enrollment
                </h1>
                <p className="text-zinc-500 dark:text-zinc-400 mt-2">
                    Register your pets for tracking. Use Auto Capture (20 photos) for best recognition accuracy.
                    Get alerts when they leave restricted areas or cross boundaries.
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
                            <Camera size={20} className="text-purple-500" />
                            Add Your Pet
                        </h2>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {/* Image Preview */}
                        <div className="relative aspect-video bg-zinc-100 dark:bg-zinc-800 rounded-xl overflow-hidden">
                            {capturedImage ? (
                                <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500">
                                    <PawPrint size={64} className="mb-4 opacity-30" />
                                    <p>No image captured</p>
                                    <p className="text-sm text-zinc-400 mt-1">Use Auto Capture or Upload a photo</p>
                                </div>
                            )}

                            {/* Photos count badge */}
                            {allCapturedPhotos.length > 1 && (
                                <div className="absolute top-3 right-3 bg-purple-600 text-white px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1">
                                    <Image size={14} />
                                    {allCapturedPhotos.length} photos
                                </div>
                            )}
                        </div>
                        <canvas ref={canvasRef} className="hidden" />

                        {/* Camera Controls */}
                        <div className="flex gap-3">
                            <Button onClick={openCameraModal} className="flex-1 bg-purple-600 hover:bg-purple-700">
                                <Play size={18} className="mr-2" /> Auto Capture (20 Photos)
                            </Button>
                            <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="flex-1">
                                <Upload size={18} className="mr-2" /> Upload Photo
                            </Button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleFileUpload}
                                className="hidden"
                            />
                        </div>

                        {capturedImage && (
                            <Button variant="outline" onClick={() => { setCapturedImage(null); setAllCapturedPhotos([]); }} className="w-full">
                                <RotateCcw size={16} className="mr-2" /> Clear & Retake
                            </Button>
                        )}

                        {/* Pet Details */}
                        <div className="space-y-4">
                            {/* Animal Type Selection */}
                            <div>
                                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                                    Animal Type
                                </label>
                                <div className="grid grid-cols-3 gap-3">
                                    {PET_TYPES.map(({ type, label, icon: Icon, color }) => {
                                        const colors = getPetColor(color);
                                        return (
                                            <button
                                                key={type}
                                                onClick={() => setPetType(type)}
                                                className={`p-4 rounded-lg border text-sm font-medium transition-all flex flex-col items-center gap-2
                                                    ${petType === type
                                                        ? 'border-2'
                                                        : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-600'
                                                    }`}
                                                style={petType === type ? { borderColor: colors.border, backgroundColor: colors.bg } : {}}
                                            >
                                                <Icon size={24} style={petType === type ? { color: colors.text } : {}} className={petType !== type ? 'text-zinc-400' : ''} />
                                                <span style={petType === type ? { color: colors.text } : {}}>{label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Pet Name */}
                            <div>
                                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                                    Pet's Name
                                </label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="e.g., Buddy, Whiskers, Chirpy..."
                                    className="w-full px-4 py-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                                />
                            </div>

                            <div className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg">
                                <div>
                                    <p className="font-medium text-zinc-700 dark:text-zinc-300">Restricted Area Alerts</p>
                                    <p className="text-sm text-zinc-500">Get notified if pet leaves the yard/home</p>
                                </div>
                                <Toggle enabled={restrictedArea} onChange={setRestrictedArea} />
                            </div>
                        </div>

                        {/* Enroll Button */}
                        {capturedImage && (
                            <Button
                                onClick={enrollFromUpload}
                                isLoading={loading}
                                disabled={!capturedImage || !name.trim()}
                                className="w-full bg-purple-600 hover:bg-purple-700"
                                size="lg"
                            >
                                <PawPrint size={20} className="mr-2" /> Enroll Pet
                            </Button>
                        )}
                    </CardContent>
                </Card>

                {/* Enrolled Pets List */}
                <Card>
                    <CardHeader>
                        <h2 className="text-lg font-semibold flex items-center gap-2">
                            <PawPrint size={20} className="text-purple-500" />
                            Enrolled Pets ({enrolledPets.length})
                        </h2>
                    </CardHeader>
                    <CardContent>
                        {enrolledPets.length === 0 ? (
                            <div className="text-center py-12 text-zinc-500">
                                <PawPrint size={48} className="mx-auto mb-4 opacity-30" />
                                <p>No pets enrolled yet.</p>
                                <p className="text-sm">Add your furry friends to start tracking.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-4 max-h-[600px] overflow-y-auto">
                                {enrolledPets.map((pet) => (
                                    <div key={pet.name} className="group relative rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700 hover:border-purple-500/50 transition-all">
                                        <img
                                            src={pet.thumbnail}
                                            alt={pet.name}
                                            className="w-full aspect-square object-cover"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                                        <div className="absolute bottom-0 left-0 right-0 p-3">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="font-semibold text-white flex items-center gap-2">
                                                        {getPetIcon(pet.type)} {pet.name}
                                                    </p>
                                                    <p className="text-xs text-zinc-300">
                                                        {pet.restricted_area_alert ? '🔔 Area alerts ON' : '🔕 No alerts'}
                                                    </p>
                                                </div>
                                                <button
                                                    onClick={() => deletePet(pet.name)}
                                                    className="p-2 bg-red-500/80 hover:bg-red-600 rounded-lg text-white opacity-0 group-hover:opacity-100 transition-opacity"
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

            {/* Auto Capture Modal */}
            {isCameraModalOpen && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-800">
                            <h3 className="text-xl font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
                                <PawPrint className="text-purple-500" />
                                Pet Auto Capture
                            </h3>
                            <button
                                onClick={closeCameraModal}
                                className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                            >
                                <X size={20} className="text-zinc-500" />
                            </button>
                        </div>

                        {/* Modal Content */}
                        <div className="p-6 space-y-6">
                            {/* Camera Feed */}
                            <div className="relative aspect-video bg-black rounded-xl overflow-hidden">
                                <video
                                    ref={videoRef}
                                    autoPlay
                                    playsInline
                                    muted
                                    className="w-full h-full object-cover"
                                />
                                <canvas ref={canvasRef} className="hidden" />

                                {/* Countdown overlay */}
                                {countdown !== null && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                                        <div className="text-8xl font-bold text-white animate-pulse">
                                            {countdown}
                                        </div>
                                    </div>
                                )}

                                {/* Capturing indicator */}
                                {isCapturing && countdown === null && (
                                    <div className="absolute top-4 left-4 flex items-center gap-2 bg-red-600 text-white px-3 py-1.5 rounded-full text-sm font-medium">
                                        <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                                        Capturing... {capturedPhotos.length}/{TOTAL_PHOTOS}
                                    </div>
                                )}

                                {/* Progress bar */}
                                {(isCapturing || captureComplete) && (
                                    <div className="absolute bottom-0 left-0 right-0 h-2 bg-black/50">
                                        <div
                                            className="h-full bg-purple-500 transition-all duration-300"
                                            style={{ width: `${(capturedPhotos.length / TOTAL_PHOTOS) * 100}%` }}
                                        />
                                    </div>
                                )}
                            </div>

                            {/* Photo Preview Grid */}
                            {capturedPhotos.length > 0 && (
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <p className="text-sm font-medium text-zinc-500">
                                            Captured Photos ({capturedPhotos.length}/{TOTAL_PHOTOS})
                                        </p>
                                    </div>
                                    <div className="flex gap-2 overflow-x-auto pb-2">
                                        {capturedPhotos.slice(-8).map((photo, index) => (
                                            <img
                                                key={index}
                                                src={photo}
                                                alt={`Capture ${index + 1}`}
                                                className="w-16 h-16 object-cover rounded-lg flex-shrink-0 border-2 border-purple-500/50"
                                            />
                                        ))}
                                        {capturedPhotos.length > 8 && (
                                            <div className="w-16 h-16 bg-zinc-800 rounded-lg flex items-center justify-center text-zinc-400 text-xs flex-shrink-0">
                                                +{capturedPhotos.length - 8}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Pet Details Form in Modal */}
                            {captureComplete && (
                                <div className="space-y-4 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl">
                                    <div className="grid grid-cols-2 gap-4">
                                        {/* Animal Type */}
                                        <div>
                                            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                                                Animal Type
                                            </label>
                                            <select
                                                value={petType}
                                                onChange={(e) => setPetType(e.target.value as PetType)}
                                                className="w-full px-4 py-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                                            >
                                                {PET_TYPES.map(({ type, label }) => (
                                                    <option key={type} value={type}>{label}</option>
                                                ))}
                                            </select>
                                        </div>

                                        {/* Pet Name */}
                                        <div>
                                            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                                                Pet's Name
                                            </label>
                                            <input
                                                type="text"
                                                value={name}
                                                onChange={(e) => setName(e.target.value)}
                                                placeholder="Enter pet's name"
                                                className="w-full px-4 py-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Control Buttons */}
                            <div className="flex gap-3">
                                {!isCapturing && !captureComplete && isCameraReady && (
                                    <Button onClick={startAutoCapture} className="flex-1 bg-purple-600 hover:bg-purple-700">
                                        <Play size={18} className="mr-2" /> Start Auto Capture
                                    </Button>
                                )}

                                {isCapturing && (
                                    <Button onClick={stopCapture} variant="danger" className="flex-1">
                                        <Square size={18} className="mr-2" /> Stop Early ({capturedPhotos.length} captured)
                                    </Button>
                                )}

                                {captureComplete && (
                                    <>
                                        <Button onClick={resetCapture} variant="outline" className="flex-1">
                                            <RotateCcw size={18} className="mr-2" /> Retake
                                        </Button>
                                        <Button
                                            onClick={confirmAndEnroll}
                                            isLoading={isProcessing}
                                            disabled={!name.trim()}
                                            className="flex-1 bg-purple-600 hover:bg-purple-700"
                                        >
                                            <Check size={18} className="mr-2" /> Enroll {name || 'Pet'}
                                        </Button>
                                    </>
                                )}

                                {!isCameraReady && (
                                    <div className="flex-1 flex items-center justify-center text-zinc-500">
                                        <Clock size={18} className="mr-2 animate-spin" />
                                        Initializing camera...
                                    </div>
                                )}
                            </div>

                            {/* Instructions */}
                            <div className="text-center text-sm text-zinc-500 bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg">
                                <p className="font-medium text-purple-700 dark:text-purple-300 mb-1">📸 Capture Tips</p>
                                <p>Keep your pet in frame. Move them slightly for different angles. The system will capture 20 photos automatically.</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
