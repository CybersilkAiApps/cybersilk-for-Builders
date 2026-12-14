// Only for labelled interaction review. These are independent, pre-existing CyberSilk studies.
import exterior from '../../developers/harbour-penthouse.webp'
import small from '../../developers/harbour-penthouse-900.webp'
import model from '../../assets/services/floor-plan.webp'
import living from '../../tour/12-banksia-ave/img/living.jpg'
import dining from '../../tour/12-banksia-ave/img/dining.jpg'
import kitchen from '../../tour/12-banksia-ave/img/kitchen.jpg'
import hall from '../../tour/12-banksia-ave/img/entry.jpg'
import bedroom from '../../tour/12-banksia-ave/img/bedroom.jpg'
import bathroom from '../../tour/12-banksia-ave/img/vanity.jpg'
import balcony from '../../tour/12-banksia-ave/img/deck.jpg'

export const review: Record<string, { src: string; mobile?: string }> = {
  exterior: { src: exterior, mobile: small },
  model: { src: model },
  living: { src: living },
  dining: { src: dining },
  kitchen: { src: kitchen },
  hall: { src: hall },
  bedroom: { src: bedroom },
  bathroom: { src: bathroom },
  balcony: { src: balcony },
}
