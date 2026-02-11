// Importar todas as thumbnails
import plentyFishThumbnail from '../../assets/plenty_fish/Thumbnail.webp'
import jaraguaThumbnail from '../../assets/jaragua/Thumbnail.webp'
import catedralThumbnail from '../../assets/catedral/Thumbnail.webp'
import ferrariThumbnail from '../../assets/ferrari/Thumbnail.webp'
import stoozThumbnail from '../../assets/stooz/Thumbnail.webp'
import mammouthThumbnail from '../../assets/mammouth/Thumbnail.webp'
import grazeThumbnail from '../../assets/graze/Thumbnail.webp'
import agapeThumbnail from '../../assets/agape/Thumbnail.webp'
import inovaSaoThumbnail from '../../assets/inova-sao/Thumbnail.webp'
import kahveThumbnail from '../../assets/kahve/Thumbnail.webp'

export interface Project {
  name: string
  slug: string
  category: 'Full project' | 'Website'
  year: number
  thumbnailPath: string // Será uma string do import do Vite
}

export const projects: Project[] = [
  {
    name: 'Plenty Fish',
    slug: 'plenty_fish',
    category: 'Full project',
    year: 2025,
    thumbnailPath: plentyFishThumbnail
  },
  {
    name: 'Jaraguá',
    slug: 'jaragua',
    category: 'Full project',
    year: 2025,
    thumbnailPath: jaraguaThumbnail
  },
  {
    name: 'Catedral da Sé',
    slug: 'catedral',
    category: 'Website',
    year: 2024,
    thumbnailPath: catedralThumbnail
  },
  {
    name: 'Ferrari',
    slug: 'ferrari',
    category: 'Website',
    year: 2024,
    thumbnailPath: ferrariThumbnail
  },
  {
    name: 'Stooz',
    slug: 'stooz',
    category: 'Full project',
    year: 2025,
    thumbnailPath: stoozThumbnail
  },
  {
    name: 'Mammouth',
    slug: 'mammouth',
    category: 'Website',
    year: 2025,
    thumbnailPath: mammouthThumbnail
  },
  {
    name: 'Graze & co',
    slug: 'graze',
    category: 'Website',
    year: 2025,
    thumbnailPath: grazeThumbnail
  },
  {
    name: 'Agape',
    slug: 'agape',
    category: 'Website',
    year: 2024,
    thumbnailPath: agapeThumbnail
  },
  {
    name: 'Inova.São',
    slug: 'inova-sao',
    category: 'Website',
    year: 2024,
    thumbnailPath: inovaSaoThumbnail
  },
  {
    name: 'Kahve',
    slug: 'kahve',
    category: 'Full project',
    year: 2023,
    thumbnailPath: kahveThumbnail
  }
]
