
import { User, UserRole } from './types';

export const MOCK_USER: User = {
  id: 'u1',
  name: 'Elena García',
  email: 'elena.garcia@ioe.edu',
  role: UserRole.TEACHER,
  avatarUrl: 'https://picsum.photos/100/100',
  specialization: ['IA', 'Big Data'],
  points: 1250
};

export const CATEGORIES = [
  // 1. Inteligencia Artificial, Datos y Analítica
  'Inteligencia Artificial',
  'Big Data',
  'Ciencia de Datos (Data Science)',
  'Machine Learning (Aprendizaje Automático)',
  'Deep Learning',
  'IA Generativa (GenAI)',
  'Business Intelligence (BI)',
  'Analítica Predictiva',
  'Minería de Datos (Data Mining)',
  'Visión por Computador',
  'Procesamiento de Lenguaje Natural (NLP)',
  'Gobierno del Dato (Data Governance)',
  'Ética en IA',

  // 2. Gestión Empresarial y Negocio
  'ERP (Planificación de Recursos Empresariales)',
  'CRM (Gestión de Relaciones con Clientes)',
  'BPM (Gestión de Procesos de Negocio)',
  'SCM (Gestión de la Cadena de Suministro)',
  'Automatización de Marketing',
  'Transformación Cultural',

  // 3. Infraestructura, Cloud y Conectividad
  'Cloud Computing',
  'IoT (Internet of Things)',
  'IIoT (Internet de las Cosas Industrial)',
  'Smart Cities (Ciudades Inteligentes)',
  'Edge Computing (Computación en el borde)',
  'Nube Híbrida',
  'Multicloud',
  'Serverless Computing',
  'Microservicios',
  'Contenedores & Kubernetes',
  'Computación Cuántica',
  'Redes 5G / 6G',

  // 4. Ciberseguridad y Confianza
  'Ciberseguridad',
  'Zero Trust (Confianza Cero)',
  'Hacking Ético',
  'Identidad Digital Soberana',
  'Gestión de Identidades y Accesos (IAM)',
  'Privacidad de Datos (GDPR/RGPD)',
  'Resiliencia Cibernética',
  'Análisis Forense Digital',

  // 5. Desarrollo, Metodologías y Automatización
  'Metodologías Ágiles',
  'DevOps',
  'DevSecOps',
  'Scrum / Kanban',
  'CI/CD (Integración Continua / Despliegue Continuo)',
  'RPA (Automatización Robótica de Procesos)',
  'Hiperautomatización',
  'Low-Code / No-Code',
  'Design Thinking',
  'Testing Automatizado',

  // 6. Blockchain y Web3
  'Blockchain',
  'Smart Contracts',
  'Web3',
  'Tokenización',
  'DeFi (Finanzas Descentralizadas)',
  'NFTs',
  'DAOs',

  // 7. Experiencia Digital e Innovación Emergente
  'Realidad Aumentada (AR) / Realidad Virtual (VR)',
  'Gemelos Digitales (Digital Twins)',
  'Metaverso Industrial',
  'Experiencia de Usuario (UX/UI)',
  'Industria 4.0 / 5.0',
  'Green Tech (Tecnología Sostenible)',

  // Otros
  'Otros Temas'
];
