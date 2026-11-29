import { Service, inject } from '@angular/core'; // tambah inject sesuai Angular 22
import { HttpClient, HttpHeaders } from '@angular/common/http'; // HTTP client untuk REST API
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs'; // Observable & sinkronisasi status jaringan
import { environment } from '../../environments/environment'; // alamat server terpusat
import { Dexieservice, PendingProduct } from './dexie'; // service IndexedDB offline

export interface Product {
  id: number;
  name: string;
  category: string;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  description: string;
  image: string;
}

// interface data cabang untuk halaman Peta Leaflet
export interface Branch {
  id: number;
  name: string;
  address: string;
  operatingHours: string;
  phone: string;
  latitude: number;
  longitude: number;
}

@Service()
export class ProductService {
  // inject HttpClient & Dexieservice serta hapus array dummy lokal UTS
  private readonly http = inject(HttpClient);
  private readonly dexie = inject(Dexieservice);
  private readonly baseUrl = environment.apiUrl;

  // stream status online/offline agar halaman Produk bisa auto-refresh saat internet menyala
  private onlineSubject = new BehaviorSubject<boolean>(navigator.onLine);
  isOnline$ = this.onlineSubject.asObservable();

  aturStatusOnline(status: boolean) {
    this.onlineSubject.next(status);
  }

  // GET semua produk dari PHP API
  ambilSemuaProduk(): Observable<any> {
    return this.http.get(`${this.baseUrl}/products.php`);
  }

  // ambil produk dari server dan simpan ke IndexedDB, fallback ke cache jika offline
  async ambilProdukDenganCache(): Promise<{ products: Product[]; fromCache: boolean; errorMsg: string }> {
    try {
      const res: any = await firstValueFrom(this.ambilSemuaProduk());
      if (res && res.result === 'success' && Array.isArray(res.data)) {
        const products: Product[] = res.data.map((p: any) => ({
          id: Number(p.id),
          name: p.name,
          category: p.category,
          buyPrice: Number(p.buyPrice),
          sellPrice: Number(p.sellPrice),
          stock: Number(p.stock),
          description: p.description,
          image: p.image || ''
        }));
        await this.dexie.simpanCacheProduk(products);
        return { products, fromCache: false, errorMsg: '' };
      }
      throw new Error(res?.message || 'Format respons server tidak valid.');
    } catch (err: any) {
      const cached = await this.dexie.ambilCacheProduk();
      if (cached.length > 0) {
        return {
          products: cached,
          fromCache: true,
          errorMsg: 'Tidak dapat terhubung ke server. Menampilkan daftar produk tersimpan terakhir.'
        };
      }
      return {
        products: [],
        fromCache: true,
        errorMsg: 'Gagal memuat data produk dan cache lokal masih kosong. Periksa koneksi internet Anda.'
      };
    }
  }

  // GET detail 1 produk berdasarkan ID dari server
  ambilProdukId(id: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/product_detail.php?id=${id}`);
  }

  // ambil detail produk dengan validasi ID dan fallback IndexedDB saat offline
  async ambilProdukDetailDenganCache(id: number): Promise<{ product?: Product; fromCache: boolean; errorMsg: string }> {
    if (isNaN(id) || id <= 0) {
      return { product: undefined, fromCache: false, errorMsg: 'ID produk tidak valid.' };
    }

    try {
      const res: any = await firstValueFrom(this.ambilProdukId(id));
      if (res && res.result === 'success' && res.data) {
        const p = res.data;
        return {
          product: {
            id: Number(p.id),
            name: p.name,
            category: p.category,
            buyPrice: Number(p.buyPrice),
            sellPrice: Number(p.sellPrice),
            stock: Number(p.stock),
            description: p.description,
            image: p.image || ''
          },
          fromCache: false,
          errorMsg: ''
        };
      }
      return {
        product: undefined,
        fromCache: false,
        errorMsg: res?.message || 'Produk tidak ditemukan.'
      };
    } catch (err) {
      const cached = await this.dexie.ambilCacheProdukId(id);
      if (cached) {
        return {
          product: cached,
          fromCache: true,
          errorMsg: 'Mode Offline: Menampilkan detail dari cache lokal.'
        };
      }
      return {
        product: undefined,
        fromCache: true,
        errorMsg: 'Gagal memuat detail produk dari server dan tidak tersedia di cache offline.'
      };
    }
  }

  // POST tambah produk ke MySQL lewat new_product.php
  tambahProduk(
    name: string,
    image: string,
    category: string,
    buyPrice: number,
    sellPrice: number,
    stock: number,
    description: string
  ): Observable<any> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams();
    body.set('name', name);
    body.set('image', image);
    body.set('category', category);
    body.set('buyPrice', buyPrice.toString());
    body.set('sellPrice', sellPrice.toString());
    body.set('stock', stock.toString());
    body.set('description', description);
    return this.http.post(`${this.baseUrl}/new_product.php`, body.toString(), { headers });
  }

  // antrean IndexedDB jika tambah produk dilakukan saat internet mati
  async simpanAntreanProdukOffline(item: PendingProduct): Promise<void> {
    await this.dexie.tambahAntreanProduk(item);
  }

  // kirim antrean offline dan segarkan cache begitu koneksi menyala kembali
  async sinkronkanAntreanDanCache(): Promise<number> {
    let synced = 0;
    const pendingList = await this.dexie.ambilAntreanProduk();
    for (let i = 0; i < pendingList.length; i++) {
      const item = pendingList[i];
      try {
        let finalImage = item.image;
        if (item.image && item.image.startsWith('data:image')) {
          const uploadRes: any = await firstValueFrom(this.unggahGambar(item.name, item.image));
          if (uploadRes && uploadRes.result === 'success') {
            finalImage = uploadRes.url;
          }
        }
        const res: any = await firstValueFrom(
          this.tambahProduk(item.name, finalImage, item.category, item.buyPrice, item.sellPrice, item.stock, item.description)
        );
        if (res && res.result === 'success' && item.id !== undefined) {
          await this.dexie.hapusAntreanProduk(item.id);
          synced++;
        }
      } catch (e) {
        // Biarkan di antrean jika pengiriman gagal
      }
    }

    await this.ambilProdukDenganCache();
    return synced;
  }

  // POST update produk ke MySQL lewat update_product.php
  ubahProduk(
    id: number,
    name: string,
    image: string,
    category: string,
    buyPrice: number,
    sellPrice: number,
    stock: number,
    description: string
  ): Observable<any> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams();
    body.set('id', id.toString());
    body.set('name', name);
    body.set('image', image);
    body.set('category', category);
    body.set('buyPrice', buyPrice.toString());
    body.set('sellPrice', sellPrice.toString());
    body.set('stock', stock.toString());
    body.set('description', description);
    return this.http.post(`${this.baseUrl}/update_product.php`, body.toString(), { headers });
  }

  // POST hapus produk dari MySQL lewat delete_product.php
  hapusProduk(id: number): Observable<any> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams();
    body.set('id', id.toString());
    return this.http.post(`${this.baseUrl}/delete_product.php`, body.toString(), { headers });
  }

  // POST upload foto base64 dari Kamera ke upload_image.php
  unggahGambar(p_name: string, p_base64: string): Observable<any> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams();
    body.set('name', p_name.toString());
    body.set('base64', p_base64.toString());
    return this.http.post(`${this.baseUrl}/upload_image.php`, body.toString(), { headers });
  }

  // GET daftar lokasi cabang toko untuk peta Leaflet
  ambilSemuaCabang(): Observable<any> {
    return this.http.get(`${this.baseUrl}/branches.php`);
  }

  // ambil cabang beserta fallback cache IndexedDB jika offline
  async ambilCabangDenganCache(): Promise<{ branches: Branch[]; fromCache: boolean; errorMsg: string }> {
    try {
      const res: any = await firstValueFrom(this.ambilSemuaCabang());
      if (res && res.result === 'success' && Array.isArray(res.data)) {
        await this.dexie.simpanCacheCabang(res.data);
        return { branches: res.data, fromCache: false, errorMsg: '' };
      }
      throw new Error(res?.message || 'Gagal memuat data cabang.');
    } catch (err) {
      const cached = await this.dexie.ambilCacheCabang();
      if (cached.length > 0) {
        return {
          branches: cached,
          fromCache: true,
          errorMsg: 'Mode Offline: Menampilkan lokasi cabang tersimpan terakhir.'
        };
      }
      return {
        branches: [],
        fromCache: true,
        errorMsg: 'Gagal memuat data lokasi cabang dari server.'
      };
    }
  }
}
