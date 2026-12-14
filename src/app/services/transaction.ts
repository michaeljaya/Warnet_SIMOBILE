import { Service, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { CartItem } from './cart';
import { Dexieservice } from './dexie';

//model interface sesuai struktur Nested JSON dari transactions.php
export interface CustomerInfo {
  name: string;
  phone: string;
  address: string;
}

export interface BranchInfo {
  id: number;
  name: string;
}

export interface TransactionDetailItem {
  productId: number;
  productName: string;
  category: string;
  sellPrice: number;
  quantity: number;
  subtotal: number;
  image: string;
}

export interface Transaction {
  id: number;
  transactionCode: string;
  date: string;
  total: number;
  paymentMethod: string;
  customer: CustomerInfo;
  branch: BranchInfo;
  items: TransactionDetailItem[];
}

@Service()
export class TransactionService {
  //inject HttpClient & Dexieservice
  private readonly http = inject(HttpClient);
  private readonly dexie = inject(Dexieservice);
  private readonly baseUrl = environment.apiUrl;

  //GET riwayat transaksi Nested JSON dari server
  ambilSemuaTransaksi(): Observable<any> {
    return this.http.get(`${this.baseUrl}/transactions.php`);
  }

  //ambil transaksi beserta cache offline di IndexedDB
  async ambilTransaksiDenganCache(): Promise<{ transactions: Transaction[]; fromCache: boolean; errorMsg: string }> {
    try {
      const res: any = await firstValueFrom(this.ambilSemuaTransaksi());
      if (res && res.result === 'success' && Array.isArray(res.data)) {
        const txs: Transaction[] = res.data;
        await this.dexie.simpanCacheTransaksi(txs);
        return { transactions: txs, fromCache: false, errorMsg: '' };
      }
      throw new Error(res?.message || 'Gagal memuat riwayat transaksi.');
    } catch (err) {
      const cached = await this.dexie.ambilCacheTransaksi();
      if (cached.length > 0) {
        return {
          transactions: cached,
          fromCache: true,
          errorMsg: 'Mode Offline: Menampilkan riwayat transaksi tersimpan terakhir.'
        };
      }
      return {
        transactions: [],
        fromCache: true,
        errorMsg: 'Tidak dapat memuat riwayat transaksi dari server.'
      };
    }
  }

  //POST checkout transaksi baru beserta data pelanggan, cabang, dan item ke MySQL
  tambahTransaksi(
    branchId: number,
    customer: CustomerInfo,
    paymentMethod: string,
    items: CartItem[]
  ): Observable<any> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams();
    body.set('branch_id', branchId.toString());
    body.set('customer_name', customer.name);
    body.set('customer_phone', customer.phone);
    body.set('customer_address', customer.address);
    body.set('payment_method', paymentMethod);

    const payloadItems = items.map(i => ({
      product_id: i.product.id,
      quantity: i.quantity
    }));
    body.set('items', JSON.stringify(payloadItems));

    return this.http.post(`${this.baseUrl}/new_transaction.php`, body.toString(), { headers });
  }

  //filter transaksi hari ini dari array hasil API
  saringTransaksiHariIni(allTx: Transaction[]): Transaction[] {
    const today = new Date();
    return allTx.filter(t => {
      const safeDateStr = typeof t.date === 'string' ? t.date.replace(' ', 'T') : t.date;
      const d = new Date(safeDateStr);
      return !isNaN(d.getTime()) &&
        d.getDate() === today.getDate() &&
        d.getMonth() === today.getMonth() &&
        d.getFullYear() === today.getFullYear();
    });
  }

  //hitung total pendapatan hari ini dari transaksi yang sudah difilter
  hitungTotalHariIni(allTx: Transaction[]): number {
    const todayTx = this.saringTransaksiHariIni(allTx);
    let total = 0;
    for (let i = 0; i < todayTx.length; i++) {
      total += Number(todayTx[i].total);
    }
    return total;
  }
}
