import { Component, OnInit, ChangeDetectorRef } from '@angular/core'; // //INI BARU: tambah ChangeDetectorRef
import { ProductService } from '../services/product';
import { TransactionService, Transaction } from '../services/transaction';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss'],
  standalone: false,
})
export class DashboardPage implements OnInit {
  totalProducts = 0;
  totalTransaksiHariIni = 0;
  totalPendapatanHariIni = 0;
  bestSeller = '-';

  // //INI BARU: state UI untuk loading, indikator offline, dan pesan error (alertButtons & refreshData() UTS dihapus)
  isLoading: boolean = false;
  isOfflineData: boolean = false;
  errorMessage: string = '';

  constructor(
    private productService: ProductService,
    private txService: TransactionService,
    private cdr: ChangeDetectorRef // //INI BARU
  ) { }

  ngOnInit() { }

  // //INI BARU: refresh otomatis setiap kali halaman tampil memakai ionViewWillEnter() + ChangeDetectorRef
  ionViewWillEnter() {
    this.muatDataDashboard();
  }

  // //INI BARU: tarik data dari REST API dengan fallback cache IndexedDB dan loading/error handling
  async muatDataDashboard() {
    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    try {
      const prodRes = await this.productService.ambilProdukDenganCache();
      const txRes = await this.txService.ambilTransaksiDenganCache();

      this.totalProducts = prodRes.products.length;
      this.isOfflineData = prodRes.fromCache || txRes.fromCache;

      if (prodRes.products.length === 0 && prodRes.errorMsg) {
        this.errorMessage = prodRes.errorMsg;
      }

      const allTx: Transaction[] = txRes.transactions;
      this.totalTransaksiHariIni = this.txService.saringTransaksiHariIni(allTx).length;
      this.totalPendapatanHariIni = this.txService.hitungTotalHariIni(allTx);
      this.bestSeller = this.hitungProdukTerlaris(allTx);

      this.cdr.markForCheck();
    } catch (err) {
      this.errorMessage = 'Terjadi kesalahan saat memuat data dashboard.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  // //INI BARU: hitung produk terlaris langsung dari array items Nested JSON transaksi
  private hitungProdukTerlaris(semuaTransaksi: Transaction[]): string {
    if (semuaTransaksi.length === 0) {
      return 'Belum ada transaksi';
    }

    const totalPerProduk: { [nama: string]: number } = {};
    for (let t = 0; t < semuaTransaksi.length; t++) {
      const items = semuaTransaksi[t].items || [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const key = item.productName;
        totalPerProduk[key] = (totalPerProduk[key] || 0) + Number(item.quantity);
      }
    }

    let namaTerlaris = '';
    let jumlahTerbanyak = 0;
    for (const nama of Object.keys(totalPerProduk)) {
      if (totalPerProduk[nama] > jumlahTerbanyak) {
        jumlahTerbanyak = totalPerProduk[nama];
        namaTerlaris = nama;
      }
    }

    return jumlahTerbanyak > 0 ? namaTerlaris : 'Belum ada transaksi';
  }
}