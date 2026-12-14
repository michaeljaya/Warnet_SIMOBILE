import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { ProductService, Product } from '../services/product';
import { CartService } from '../services/cart';

@Component({
  selector: 'app-produk',
  templateUrl: './produk.page.html',
  styleUrls: ['./produk.page.scss'],
  standalone: false,
})
export class ProdukPage implements OnInit, OnDestroy {

  cariProduk: string = '';
  kategoriDipilih: string = 'Semua';
  semuaProduk: Product[] = [];

  isLoading: boolean = false;
  isOfflineCache: boolean = false;
  errorMessage: string = '';
  lastSyncTime: string = '';

  private onlineSub: Subscription | undefined;

  constructor(
    private productService: ProductService,
    private cartService: CartService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    //muat ulang otomatis saat koneksi kembali
    this.onlineSub = this.productService.isOnline$.subscribe(online => {
      if (online && this.isOfflineCache) {
        this.muatProduk();
      }
    });
  }

  //perbarui daftar produk tiap buka tab
  ionViewWillEnter() {
    this.muatProduk();
  }

  //hentikan listener saat halaman ditutup
  ngOnDestroy() {
    if (this.onlineSub) {
      this.onlineSub.unsubscribe();
    }
  }

  //ambil produk dari API atau cache offline
  async muatProduk() {
    this.isLoading = this.semuaProduk.length === 0;
    this.errorMessage = '';
    this.cdr.markForCheck();

    try {
      const hasil = await this.productService.ambilProdukDenganCache();
      this.semuaProduk = hasil.products;
      if (this.semuaProduk.length > 0) {
        this.cartService.sinkronkanDenganProduk(this.semuaProduk);
      }
      this.isOfflineCache = hasil.fromCache;
      this.errorMessage = hasil.errorMsg;

      const savedSync = localStorage.getItem('simobile_last_sync');
      this.lastSyncTime = savedSync ? savedSync : '';
    } catch (err) {
      if (this.semuaProduk.length === 0) {
        this.errorMessage = 'Gagal memuat daftar produk.';
      }
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  //saring produk sesuai kategori dan pencarian
  get filterProduk(): Product[] {
    let filter = this.semuaProduk;

    if (this.kategoriDipilih !== 'Semua') {
      filter = filter.filter(p => p.category === this.kategoriDipilih);
    }

    if (this.cariProduk) {
      filter = filter.filter(p =>
        p.name.toLowerCase().includes(this.cariProduk.toLowerCase())
      );
    }

    return filter;
  }

  tambahKeKeranjang(product: Product) {
    if (this.sisaStok(product) > 0) {
      this.cartService.tambahKeranjang(product);
    }
  }

  dapatkanQtyKeranjang(product: Product): number {
    return this.cartService.ambilQtyDiKeranjang(product.id);
  }

  //hitung sisa stok dikurangi isi keranjang
  sisaStok(product: Product): number {
    return this.cartService.ambilSisaStok(product);
  }

  kurangiQtyKeranjang(product: Product) {
    this.cartService.kurangiQtyKeranjang(product.id);
  }

  get totalCartItems(): number {
    let total = 0;
    const keranjang = this.cartService.ambilKeranjang();
    for (let i = 0; i < keranjang.length; i++) {
      total += keranjang[i].quantity;
    }
    return total;
  }
}