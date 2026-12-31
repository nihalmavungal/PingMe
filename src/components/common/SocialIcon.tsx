import {
  Briefcase,
  Camera,
  Code2,
  ExternalLink,
  Globe,
  Link2,
  MessageCircle,
  MessageSquare,
  Send,
  Share2,
  Video,
} from 'lucide-react';
import type { SocialPlatform } from '@/types';

interface SocialIconProps {
  platform: SocialPlatform;
  className?: string;
}

export function SocialIcon({ platform, className = 'h-4 w-4' }: SocialIconProps) {
  switch (platform) {
    case 'linkedin':
      return <Briefcase className={className} />;
    case 'instagram':
      return <Camera className={className} />;
    case 'github':
      return <Code2 className={className} />;
    case 'whatsapp':
      return <MessageCircle className={className} />;
    case 'telegram':
      return <Send className={className} />;
    case 'x':
      return <Share2 className={className} />;
    case 'facebook':
      return <Globe className={className} />;
    case 'youtube':
      return <Video className={className} />;
    case 'discord':
      return <MessageSquare className={className} />;
    case 'website':
      return <ExternalLink className={className} />;
    case 'custom':
    default:
      return <Link2 className={className} />;
  }
}
