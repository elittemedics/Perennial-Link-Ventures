/** Removes vendor contact details from buyer-facing product card payloads. */
export function toPublicProduct<T extends object>(product: T): T {
  const publicProduct: any = { ...product };
  delete publicProduct.whatsappPhone;
  if (publicProduct.business) {
    publicProduct.business = { ...publicProduct.business };
    delete publicProduct.business.phone;
    delete publicProduct.business.whatsapp;
    delete publicProduct.business.email;
  }
  return publicProduct;
}

/** Removes vendor payout/contact details from buyer-facing business API data. */
export function toPublicBusiness<T extends object>(business: T): T {
  const publicBusiness: any = { ...business };
  delete publicBusiness.phone;
  delete publicBusiness.whatsapp;
  delete publicBusiness.email;
  delete publicBusiness.website;
  delete publicBusiness.socialLinks;
  delete publicBusiness.paystackSubaccountCode;
  delete publicBusiness.contacts;
  if (publicBusiness.owner) {
    publicBusiness.owner = {
      id: publicBusiness.owner.id,
      name: publicBusiness.owner.name,
      image: publicBusiness.owner.image,
    };
  }
  if (Array.isArray(publicBusiness.products)) {
    publicBusiness.products = publicBusiness.products.map(toPublicProduct);
  }
  return publicBusiness;
}
