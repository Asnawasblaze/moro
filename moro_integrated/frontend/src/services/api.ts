const API_BASE = '/api';

export const api = {
    // Camera
    async startCamera() {
        const res = await fetch(`${API_BASE}/camera/start`, { method: 'POST' });
        return res.json();
    },

    async stopCamera() {
        const res = await fetch(`${API_BASE}/camera/stop`, { method: 'POST' });
        return res.json();
    },

    getVideoFeedUrl() {
        return `${API_BASE}/video_feed`;
    },

    // Stats
    async getStats() {
        const res = await fetch(`${API_BASE}/stats`);
        return res.json();
    },

    // Models
    async toggleModel(model: string, enabled: boolean) {
        const res = await fetch(`${API_BASE}/models/toggle`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model, enabled }),
        });
        return res.json();
    },

    async getModelsStatus() {
        const res = await fetch(`${API_BASE}/models/status`);
        return res.json();
    },

    // Faces
    async enrollFace(image: string, name: string, role: string) {
        const res = await fetch(`${API_BASE}/faces/enroll`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image, name, role }),
        });
        return res.json();
    },

    async enrollMultipleFaces(images: string[], name: string, role: string) {
        const res = await fetch(`${API_BASE}/faces/enroll-multiple`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ images, name, role }),
        });
        return res.json();
    },

    async listFaces() {
        const res = await fetch(`${API_BASE}/faces/list`);
        return res.json();
    },

    async deleteFace(name: string) {
        const res = await fetch(`${API_BASE}/faces/delete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name }),
        });
        return res.json();
    },

    async reloadFaceModel() {
        const res = await fetch(`${API_BASE}/faces/reload`, {
            method: 'POST',
        });
        return res.json();
    },

    // Pets
    async enrollPet(image: string, name: string, type: string, restrictedArea: boolean) {
        const res = await fetch(`${API_BASE}/pets/enroll`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image, name, type, restricted_area: restrictedArea }),
        });
        return res.json();
    },

    async listPets() {
        const res = await fetch(`${API_BASE}/pets/list`);
        return res.json();
    },

    async deletePet(name: string) {
        const res = await fetch(`${API_BASE}/pets/delete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name }),
        });
        return res.json();
    },

    // Siren
    async toggleSiren() {
        const res = await fetch(`${API_BASE}/siren/toggle`, { method: 'POST' });
        return res.json();
    },

    // History
    async getAlerts() {
        const res = await fetch(`${API_BASE}/alerts`);
        return res.json();
    },

    async getThreatAlerts() {
        const res = await fetch(`${API_BASE}/threat-alerts`);
        return res.json();
    },

    async getEventHistory(limit = 50, model = '') {
        const res = await fetch(`${API_BASE}/history/events?limit=${limit}&model=${model}`);
        return res.json();
    },

    async getVisitorHistory(date?: string) {
        const param = date ? `?date=${date}` : '';
        const res = await fetch(`${API_BASE}/history/visitors${param}`);
        return res.json();
    },

    async getAttendance(date?: string) {
        const param = date ? `?date=${date}` : '';
        const res = await fetch(`${API_BASE}/history/attendance${param}`);
        return res.json();
    },

    // Voice Enrollment (from moro_final/enroll_face.py)
    async initVoice() {
        const res = await fetch(`${API_BASE}/voice/init`, { method: 'POST' });
        return res.json();
    },

    async voiceSpeak(text: string, lang: string = 'en') {
        const res = await fetch(`${API_BASE}/voice/speak`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, lang }),
        });
        return res.json();
    },

    async voiceListen(seconds: number = 4) {
        const res = await fetch(`${API_BASE}/voice/listen`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ seconds }),
        });
        return res.json();
    },

    async startVoiceEnrollment() {
        const res = await fetch(`${API_BASE}/voice/enroll/start`, { method: 'POST' });
        return res.json();
    },

    async voiceGetName() {
        const res = await fetch(`${API_BASE}/voice/enroll/get-name`, { method: 'POST' });
        return res.json();
    },

    async voiceConfirmEnrollment(name: string, success: boolean, error?: string) {
        const res = await fetch(`${API_BASE}/voice/enroll/confirm`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, success, error }),
        });
        return res.json();
    },

    async cancelVoiceEnrollment() {
        const res = await fetch(`${API_BASE}/voice/enroll/cancel`, { method: 'POST' });
        return res.json();
    },

    async getVoiceStatus() {
        const res = await fetch(`${API_BASE}/voice/status`);
        return res.json();
    },

    async stopVoice() {
        const res = await fetch(`${API_BASE}/voice/stop`, { method: 'POST' });
        return res.json();
    },
};
