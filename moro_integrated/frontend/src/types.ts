export enum ModelType {
    SECURITY = 'MODEL_1_SECURITY',
    THREAT = 'MODEL_2_THREAT',
    DASHCAM = 'MODEL_3_DASHCAM',
    ANALYTICS = 'MODEL_4_ANALYTICS',
    ASSETS = 'MODEL_5_ASSETS',
}

export interface SystemState {
    current_people: number;
    total_visitors: number;
    last_alert: string;
    hazard_detected: boolean;
    violence_detected: boolean;
    objects_in_scene: string[];
    active_faces: string[];
    face_roles: string[];
    pets_detected: string[];
    alerts: Alert[];
    audio_status: string;
    active_models: Record<string, boolean>;
    siren_active: boolean;
    camera_active: boolean;
}

export interface Alert {
    type: string;
    message: string;
    time: string;
    priority: boolean;
    model?: string;
}

export interface EnrolledFace {
    name: string;
    role: string;
    enrolled_at: string;
    thumbnail: string;
}

export interface EnrolledPet {
    name: string;
    type: string;
    restricted_area_alert: boolean;
    enrolled_at: string;
    thumbnail: string;
}

export interface Visitor {
    id: string;
    name: string;
    role: 'Family' | 'Staff' | 'Guest' | 'Unknown';
    status: 'In' | 'Out';
    entryTime: string;
    exitTime?: string;
}

export interface EventLog {
    id: number;
    type: string;
    message: string;
    timestamp: string;
    priority: number;
    model: string;
}
