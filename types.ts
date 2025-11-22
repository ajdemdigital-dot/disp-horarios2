
export enum UserRole {
  TEACHER = 'TEACHER',
  ADMIN = 'ADMIN',
  COORDINATOR = 'COORDINATOR'
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  requiredPoints: number;
  category: string;
  awardedAt?: string; // Opcional, presente cuando se une con user_badges
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  specialization?: string[];
  points: number;
  bio?: string;
  website?: string;
  isMentor?: boolean; 
  
  // Nuevas propiedades para privacidad y métricas
  contactVisibility?: 'ALL' | 'COORDINATOR' | 'NONE';
  metrics?: TeacherMetrics;
  badges?: Badge[]; // Nuevo US-GAM-002

  // Configuración IA Generativa (US-TECH-005)
  imageProvider?: 'GEMINI' | 'LOCAL';
  localImageEndpoint?: string;
}

export interface TeacherMetrics {
    flexibilityScore: number; // 0-5 (Basado en cambios/aceptaciones)
    reliabilityScore: number; // 0-100% (Adherencia a horario)
    responseTime: number; // horas
    occupancyRate: number; // %
}

// --- Tipos para Disponibilidad ---

export interface AvailabilityPattern {
  id?: string;
  userId: string;
  dayOfWeek: number; // 0 (Domingo) - 6 (Sábado)
  startTime: string; // "09:00"
  endTime: string;   // "14:00"
  startDate: string; // "2023-01-01" (Nuevo)
  endDate: string;   // "2023-06-30" (Nuevo)
}

export interface AvailabilityOverride {
  id?: string;
  userId: string;
  date: string; // "2023-10-27"
  startTime: string;
  endTime: string;
  isAvailable: boolean; // true = libre extra, false = ocupado (bloqueo)
  reason?: string; // "Clase Master", "Médico", etc. (Nuevo: Nivel de detalle)
}

export interface MatchingResult {
  user: User;
  matchPercentage: number; // 0 to 100
  availableSessions: number;
  totalSessions: number;
  conflicts: string[]; // Array of dates/reasons where match failed
  metrics?: TeacherMetrics; // Nuevo: Para ranking
}

// Helper para el generador de lotes
export interface BatchRule {
  startDate: string;
  endDate: string;
  daysOfWeek: number[]; // [1, 3, 5] Lunes, Miércoles, Viernes
  startTime: string;
  endTime: string;
  useAlternatingWeeks: boolean;
  weekType?: 'ODD' | 'EVEN' | 'ALL'; // Semanas Impares, Pares o Todas
  bufferMinutes?: number; // Tiempo extra antes/después
}

// --- Tipos Faltantes Añadidos ---

export enum PostType {
  NEWS = 'NEWS',
  ACTIVITY_IDEA = 'ACTIVITY_IDEA',
  SYLLABUS_PROPOSAL = 'SYLLABUS_PROPOSAL',
  POLL = 'POLL',
  INNOVATION_CHALLENGE = 'INNOVATION_CHALLENGE'
}

export interface Comment {
  id: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt: string;
  isAccepted?: boolean;
}

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  type: PostType;
  title: string;
  content: string;
  tags?: string[];
  votes: number;
  imageUrl?: string;
  createdAt: string;
  groupId?: string;
  comments?: Comment[];
}

export interface Resource {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  description?: string;
  url: string;
  category: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export enum EventType {
  MEETING = 'Reunión',
  WEBINAR = 'Webinar',
  DEADLINE = 'Entrega',
  WORKSHOP = 'Taller'
}

export interface CalendarEvent {
  id: string;
  creatorId: string;
  creatorName: string;
  title: string;
  description?: string;
  eventDate: string;
  type: EventType;
  link?: string;
  createdAt: string;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export interface PollOption {
  id: string;
  text: string;
  votes: number;
  imageUrl?: string; // Opcional si decidimos poner imágenes en encuestas
}

export interface PostVersion {
  id: string;
  postId: string;
  previousTitle: string;
  previousContent: string;
  changedAt: string;
}

export interface Group {
  id: string;
  name: string;
  description?: string;
  isPrivate: boolean;
  imageUrl?: string;
  createdBy: string;
  createdAt: string;
  memberCount: number;
  isMember: boolean;
}

export interface MentorshipRequest {
  id: string;
  mentorId: string;
  studentId: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  message: string;
  createdAt: string;
  mentor?: { full_name: string; avatar_url?: string };
  student?: { full_name: string; avatar_url?: string };
}

export interface Report {
  id: string;
  reporterId: string;
  targetType: 'POST' | 'COMMENT';
  targetId: string;
  reason: string;
  status: 'PENDING' | 'RESOLVED' | 'DISMISSED';
  createdAt: string;
  // Optional joined fields for UI
  reporterName?: string;
  targetContentSnippet?: string; // Content preview
}

// --- NEW: Training Types (US-EDU-001) ---
export interface TrainingModule {
    id: string;
    title: string;
    description: string;
    authorId: string;
    authorName?: string;
    category: string;
    difficultyLevel: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
    durationMinutes: number;
    createdAt: string;
    progressStatus?: 'STARTED' | 'COMPLETED' | null;
}

export interface TrainingChapter {
    id: string;
    moduleId: string;
    title: string;
    content: string;
    videoUrl?: string;
    order: number;
}