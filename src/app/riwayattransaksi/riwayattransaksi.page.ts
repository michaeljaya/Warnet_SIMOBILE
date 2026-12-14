import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { TransactionService, Transaction } from '../services/transaction';

@Component({
  selector: 'app-riwayattransaksi',
  templateUrl: './riwayattransaksi.page.html',
  styleUrls: ['./riwayattransaksi.page.scss'],
  standalone: false,
})
export class RiwayattransaksiPage implements OnInit {
  transactions: Transaction[] = [];
  selectedTx: Transaction | null = null;

  //state loading, offline cache, dan error API
  isLoading: boolean = false;
  isOfflineCache: boolean = false;
  errorMessage: string = '';

  constructor(
    private txService: TransactionService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() { }

  //riwayat otomatis diperbarui tiap halaman dibuka
  ionViewWillEnter() {
    this.muatTransaksi();
  }

  //ambil riwayat transaksi Nested JSON dari API + cache offline
  async muatTransaksi() {
    this.isLoading = this.transactions.length === 0;
    this.errorMessage = '';
    this.cdr.markForCheck();

    try {
      const hasil = await this.txService.ambilTransaksiDenganCache();
      this.transactions = hasil.transactions;
      this.isOfflineCache = hasil.fromCache;
      this.errorMessage = hasil.errorMsg;
    } catch (err) {
      if (this.transactions.length === 0) {
        this.errorMessage = 'Gagal memuat riwayat transaksi.';
      }
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  tampilkanDetail(tx: Transaction) {
    this.selectedTx = this.selectedTx?.id === tx.id ? null : tx;
  }
}
