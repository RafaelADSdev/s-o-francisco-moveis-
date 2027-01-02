export const instagram = 'https://www.instagram.com/sao_francisco_moveis/'
// Número de destino conforme exibido no perfil do WhatsApp Business da loja.
export const storeWhatsapp = '558187401810'
export const storeLocation = {
  street: 'Rua Francisco Gomes, 283',
  neighborhood: 'Caixa d’Água',
  city: 'Olinda',
  state: 'PE',
  postalCode: '53210-230',
  country: 'BR',
}
export const address = [storeLocation.street, storeLocation.neighborhood, storeLocation.city, storeLocation.state, storeLocation.postalCode].join(', ')
export const directions = 'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(address+', Brasil')
export const brand = 'São Francisco Móveis'
export const deliveryRegion = 'Região Metropolitana do Recife'
export const storeDescription = `Sofás, mesas, camas e guarda-roupas na São Francisco Móveis, em Olinda. Entregamos em toda a ${deliveryRegion}. Consulte o frete.`

export function whatsappLink(phone: string, message?: string) {
  return 'https://wa.me/' + phone.replace(/\D/g, '') + (message ? '?text=' + encodeURIComponent(message) : '')
}

export function displayPhone(phone: string) {
  return phone.replace(/^55(\d{2})(\d{4,5})(\d{4})$/, '+55 $1 $2-$3')
}

