import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, LoadingController } from '@ionic/angular/lazy'; //untuk dialog alert dan spinner loading
import { CartService } from '../services/cart';
import { ProductService, Branch } from '../services/product';
import { TransactionService } from '../services/transaction';

@Component({
  selector: 'app-transaksi',
  templateUrl: './transaksi.page.html',
  styleUrls: ['./transaksi.page.scss'],
  standalone: false,
})
export class TransaksiPage implements OnInit {
  //data cabang & pelanggan untuk dikirim ke endpoint Nested JSON
  branches: Branch[] = [];
  selectedBranchId: number = 1;
  customerName: string = 'Pelanggan Umum';
  customerPhone: string = '-';
  customerAddress: string = 'Ambil di Toko';
  paymentMethod: string = 'Tunai';

  constructor(
    public cartService: CartService,
    public transactionService: TransactionService,
    private productService: ProductService,
    private alertController: AlertController,
    private loadingCtrl: LoadingController,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) { }

  ngOnInit() {
    //muat preferensi cabang yang tersimpan di Local Storage
    const savedBranch = localStorage.getItem('simobile_branch_id');
    if (savedBranch) {
      this.selectedBranchId = Number(savedBranch);
    }
  }

  //muat ulang cabang dan keranjang tiap halaman dibuka
  ionViewWillEnter() {
    this.muatCabang();
    this.cdr.detectChanges();
  }

  async muatCabang() {
    const res = await this.productService.ambilCabangDenganCache();
    this.branches = res.branches;
    if (this.branches.length > 0 && !this.branches.some(b => b.id === this.selectedBranchId)) {
      this.selectedBranchId = this.branches[0].id;
    } else if (this.branches.length === 0 && res.errorMsg) {
      const errAlert = await this.alertController.create({
        header: 'Gagal Memuat Cabang',
        message: res.errorMsg,
        buttons: ['OK']
      });
      await errAlert.present();
    }
    this.cdr.markForCheck();
  }

  //simpan cabang pilihan kasir ke Local Storage
  simpanPreferensiCabang() {
    localStorage.setItem('simobile_branch_id', this.selectedBranchId.toString());
  }

  async prosesCheckout() {
    const keranjang = this.cartService.ambilKeranjang();
    if (keranjang.length === 0) {
      const alertKosong = await this.alertController.create({
        header: 'Keranjang Kosong',
        message: 'Anda belum menambahkan produk apapun ke keranjang.',
        buttons: ['Mengerti']
      });
      await alertKosong.present();
      return;
    }

    //cegah checkout jika perangkat sedang offline (keranjang tetap aman di Local Storage)
    if (!navigator.onLine) {
      const alertOffline = await this.alertController.create({
        header: 'Butuh Koneksi Internet',
        message: 'Keranjang Anda aman tersimpan di Local Storage. Checkout ke database server memerlukan koneksi internet.',
        buttons: ['OK']
      });
      await alertOffline.present();
      return;
    }

    const alertKonfirmasi = await this.alertController.create({
      header: 'Konfirmasi Pesanan',
      message: `Proses transaksi Rp ${this.cartService.hitungTotal().toLocaleString()} untuk ${this.customerName}?`,
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Konfirmasi',
          handler: async () => {
            //kirim transaksi ke server new_transaction.php dengan loading indicator
            const loading = await this.loadingCtrl.create({ message: 'Menyimpan transaksi ke server...' });
            await loading.present();

            this.transactionService.tambahTransaksi(
              this.selectedBranchId,
              {
                name: this.customerName.trim() || 'Pelanggan Umum',
                phone: this.customerPhone.trim() || '-',
                address: this.customerAddress.trim() || '-'
              },
              this.paymentMethod,
              keranjang
            ).subscribe({
              next: async (res: any) => {
                await loading.dismiss();
                if (res && res.result === 'success') {
                  this.cartService.kosongkanKeranjang();
                  const alertSukses = await this.alertController.create({
                    header: 'Berhasil',
                    message: `Transaksi ${res.transaction_code} tersimpan di server!`,
                    buttons: [{ text: 'Lihat Riwayat', handler: () => this.router.navigate(['/riwayattransaksi']) }]
                  });
                  await alertSukses.present();
                } else {
                  const fail = await this.alertController.create({
                    header: 'Checkout Gagal',
                    message: res?.message || 'Gagal menyimpan transaksi ke database.',
                    buttons: ['OK']
                  });
                  await fail.present();
                }
              },
              error: async () => {
                await loading.dismiss();
                const err = await this.alertController.create({
                  header: 'Koneksi Error',
                  message: 'Gagal menghubungi endpoint new_transaction.php.',
                  buttons: ['OK']
                });
                await err.present();
              }
            });
          }
        }
      ]
    });
    await alertKonfirmasi.present();
  }

  hapusItem(productId: number) {
    this.cartService.hapusDariKeranjang(productId);
  }

  tambahQty(product: any) {
    this.cartService.tambahKeranjang(product);
  }

  kurangiQty(product: any) {
    this.cartService.kurangiQtyKeranjang(product.id); //kurangi qty di keranjang
  }
}
