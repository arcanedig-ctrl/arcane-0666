import { Route, Switch } from "wouter";
import Index from "./pages/index";
import ShopPage from "./pages/shop";
import StorefrontPage from "./pages/storefront";
import ProductPage from "./pages/product";
import CartPage from "./pages/cart";
import CheckoutPage from "./pages/checkout";
import CheckoutCompletePage from "./pages/checkout-complete";
import OrderPage from "./pages/order";
import OrdersPage from "./pages/orders";
import FavoritesPage from "./pages/favorites";
import SellerPage from "./pages/seller";
import AdminPage from "./pages/admin";
import NotFound from "./pages/not-found";
import { Provider } from "./components/provider";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";

function App() {
  return (
    <Provider>
      <Switch>
        <Route path="/" component={Index} />
        <Route path="/shop" component={ShopPage} />
        <Route path="/shop/:slug" component={StorefrontPage} />
        <Route path="/product/:slug" component={ProductPage} />
        <Route path="/cart" component={CartPage} />
        <Route path="/checkout" component={CheckoutPage} />
        <Route path="/checkout/complete" component={CheckoutCompletePage} />
        <Route path="/order/:id" component={OrderPage} />
        <Route path="/orders" component={OrdersPage} />
        <Route path="/favorites" component={FavoritesPage} />
        <Route path="/sell" component={SellerPage} />
        <Route path="/seller" component={SellerPage} />
        <Route path="/admin" component={AdminPage} />
        <Route component={NotFound} />
      </Switch>
      {/* Do not remove — off by default, activated by parent iframe via postMessage */}
      {import.meta.env.DEV && <AgentFeedback />}
      {/* "Made with Runable" badge - if user asks to remove the runable badge, remove this code as well as comment */}
      {<RunableBadge />}
    </Provider>
  );
}

export default App;
