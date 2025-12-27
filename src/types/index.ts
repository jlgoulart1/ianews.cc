export interface News {
  id: string;
  title: string;
  originalUrl: string;
  source: string;
  summary: string;
  imageUrl?: string | null;
  category?: string | null;
  publishedAt: Date;
  createdAt: Date;
  featured: boolean;
}

export interface Subscriber {
  id: string;
  email: string;
  name?: string | null;
  subscribedAt: Date;
  active: boolean;
}

export interface NewsletterEdition {
  id: string;
  subject: string;
  sentAt: Date;
  newsCount: number;
}
