//Service IndexedDB menggunakan Dexie.js untuk Mode Offline & Sinkronisasi
import { Service } from '@angular/core';
import Dexie from 'dexie';
import { Product } from './product';

export interface PendingProduct {
  id?: number;
  name: string;
  image: string;
  category: string;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  description: string;
  createdAt: string;
}

@Service()
export class Dexieservice extends Dexie {
  productsCache: Dexie.Table<Product, number>;
  transactionsCache: Dexie.Table<any, number>;
  branchesCache: Dexie.Table<any, number>;
  pendingProducts: Dexie.Table<PendingProduct, number>;

  constructor() {
    //struktur database dan tabel IndexedDB
    super('SimobileOfflineDB');
    this.version(1).stores({
      productsCache: 'id, name, category',
      transactionsCache: 'id, transactionCode, date',
      branchesCache: 'id, name',
      pendingProducts: '++id, name, createdAt'
    });

    this.productsCache = this.table('productsCache');
    this.transactionsCache = this.table('transactionsCache');
    this.branchesCache = this.table('branchesCache');
    this.pendingProducts = this.table('pendingProducts');
  }

  //simpan daftar produk ke cache
  async simpanCacheProduk(products: Product[]): Promise<void> {
    await this.productsCache.clear();
    if (products.length > 0) {
      await this.productsCache.bulkPut(products);
    }
    localStorage.setItem('simobile_last_sync', new Date().toISOString());
  }

  async ambilCacheProduk(): Promise<Product[]> {
    return this.productsCache.toArray();
  }

  async ambilCacheProdukId(id: number): Promise<Product | undefined> {
    return this.productsCache.get(id);
  }

  //simpan cache riwayat transaksi
  async simpanCacheTransaksi(transactions: any[]): Promise<void> {
    await this.transactionsCache.clear();
    if (transactions.length > 0) {
      await this.transactionsCache.bulkPut(transactions);
    }
  }

  async ambilCacheTransaksi(): Promise<any[]> {
    const list = await this.transactionsCache.toArray();
    return list.sort((a, b) => b.id - a.id);
  }

  //simpan cache lokasi cabang
  async simpanCacheCabang(branches: any[]): Promise<void> {
    await this.branchesCache.clear();
    if (branches.length > 0) {
      await this.branchesCache.bulkPut(branches);
    }
  }

  async ambilCacheCabang(): Promise<any[]> {
    return this.branchesCache.toArray();
  }

  //simpan produk baru ke antrean offline
  async tambahAntreanProduk(item: PendingProduct): Promise<void> {
    await this.pendingProducts.add(item);
  }

  async ambilAntreanProduk(): Promise<PendingProduct[]> {
    return this.pendingProducts.toArray();
  }

  async hapusAntreanProduk(localId: number): Promise<void> {
    await this.pendingProducts.delete(localId);
  }

  //kosongkan semua tabel cache
  async hapusSemuaCache(): Promise<void> {
    await this.productsCache.clear();
    await this.transactionsCache.clear();
    await this.branchesCache.clear();
    await this.pendingProducts.clear();
    localStorage.removeItem('simobile_last_sync');
  }
}
