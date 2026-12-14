import { Service } from '@angular/core';
import { Product } from './product';

export interface CartItem {
  product: Product;
  quantity: number;
}

@Service()
export class CartService {
  //key Local Storage untuk menyimpan keranjang yang belum checkout
  private readonly STORAGE_KEY = 'simobile_cart';
  cart: CartItem[] = [];

  //langsung muat keranjang dari Local Storage saat aplikasi dibuka
  constructor() {
    this.muatDariLocalStorage();
  }

  //baca JSON array keranjang dari Local Storage
  private muatDariLocalStorage() {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          this.cart = parsed;
        }
      }
    } catch (e) {
      this.cart = [];
    }
  }

  //simpan setiap perubahan keranjang ke Local Storage
  private simpanKeLocalStorage() {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.cart));
  }

  ambilKeranjang(): CartItem[] {
    return this.cart;
  }

  //perbarui harga, nama, dan batas stok keranjang sesuai data server terbaru
  //ini method fgnsinya kalau brng udh di CO dikeranjang, semisal ada perubahan harga dari server langsung update
  sinkronkanDenganProduk(products: Product[]) {
    if (!Array.isArray(products) || products.length === 0) return;

    const updatedCart: CartItem[] = [];
    for (let i = 0; i < this.cart.length; i++) {
      const item = this.cart[i];
      if (!item || !item.product) continue;
      const latest = products.find(p => p.id === item.product.id);
      if (!latest || latest.stock <= 0) {
        continue; //hapus dari keranjang jika produk sudah dihapus atau stok habis
      }
      const adjustedQty = Math.min(item.quantity, latest.stock);
      updatedCart.push({ product: { ...latest }, quantity: adjustedQty });
    }

    this.cart = updatedCart;
    this.simpanKeLocalStorage();
  }

  //ambil jumlah item tertentu yang sudah berada di keranjang
  ambilQtyDiKeranjang(productId: number): number {
    for (let i = 0; i < this.cart.length; i++) {
      if (this.cart[i].product.id === productId) {
        return this.cart[i].quantity;
      }
    }
    return 0;
  }

  //hitung stok tersisa tanpa merusak angka stok asli yang datang dari REST API
  ambilSisaStok(product: Product): number {
    return Math.max(0, product.stock - this.ambilQtyDiKeranjang(product.id));
  }

  tambahKeranjang(product: Product) {
    //cek batas stok berdasarkan API dikurangi isi keranjang
    if (this.ambilSisaStok(product) <= 0) {
      return;
    }

    let sudahAda = false;
    for (let i = 0; i < this.cart.length; i++) {
      if (this.cart[i].product.id === product.id) {
        this.cart[i].quantity += 1;
        this.cart[i].product = { ...product };
        sudahAda = true;
        break;
      }
    }

    if (!sudahAda) {
      this.cart.push({ product: { ...product }, quantity: 1 });
    }

    this.simpanKeLocalStorage(); //persist ke Local Storage
  }

  //helper pengurangan qty yang konsisten menyimpan ke Local Storage
  kurangiQtyKeranjang(productId: number) {
    for (let i = 0; i < this.cart.length; i++) {
      if (this.cart[i].product.id === productId) {
        if (this.cart[i].quantity > 1) {
          this.cart[i].quantity -= 1;
          this.simpanKeLocalStorage();
        } else {
          this.hapusDariKeranjang(productId);
        }
        break;
      }
    }
  }

  hapusDariKeranjang(productId: number) {
    for (let i = 0; i < this.cart.length; i++) {
      if (this.cart[i].product.id === productId) {
        this.cart.splice(i, 1);
        break;
      }
    }
    this.simpanKeLocalStorage(); //perbarui Local Storage setelah item dihapus
  }

  hitungTotal(): number {
    let totalHarga = 0;
    for (let i = 0; i < this.cart.length; i++) {
      totalHarga += this.cart[i].product.sellPrice * this.cart[i].quantity;
    }
    return totalHarga;
  }

  kosongkanKeranjang() {
    this.cart.length = 0;
    localStorage.removeItem(this.STORAGE_KEY); //hapus data keranjang di Local Storage setelah checkout
  }
}
