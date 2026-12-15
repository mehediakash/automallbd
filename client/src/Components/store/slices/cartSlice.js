import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  userInfo: [],
  products: [],
  customerUser: null,
  customerToken: null,
};

export const orebiSlice = createSlice({
  name: "orebi",
  initialState,
  reducers: {
    setCustomerAuth: (state, action) => {
      const { user, token } = action.payload || {};
      state.customerUser = user || null;
      state.customerToken = token || null;
      if (token) {
        localStorage.setItem("automall_customer_token", token);
      } else {
        localStorage.removeItem("automall_customer_token");
      }
      if (user) {
        localStorage.setItem("automall_customer_user", JSON.stringify(user));
      } else {
        localStorage.removeItem("automall_customer_user");
      }
    },
    logoutCustomer: (state) => {
      state.customerUser = null;
      state.customerToken = null;
      localStorage.removeItem("automall_customer_token");
      localStorage.removeItem("automall_customer_user");
    },
    addToCart: (state, action) => {
      const item = state.products.find(
        (item) =>
          item._id === action.payload._id &&
          (item.size || null) === (action.payload.size || null) &&
          (item.color || null) === (action.payload.color || null),
      );
      if (item) {
        item.quantity += action.payload.quantity;
        if (action.payload.effectiveMoq) {
          item.effectiveMoq = action.payload.effectiveMoq;
        }
      } else {
        state.products.push(action.payload);
      }
    },
    increaseQuantity: (state, action) => {
      const item = state.products.find(
        (item) => item._id === action.payload._id,
      );
      if (item) {
        item.quantity++;
      }
    },
    drecreaseQuantity: (state, action) => {
      const item = state.products.find(
        (item) => item._id === action.payload._id,
      );
      if (!item) return;
      const minQty = Math.max(1, Number(item.effectiveMoq || 1));
      if (item.quantity <= minQty) {
        item.quantity = minQty;
      } else {
        item.quantity--;
      }
    },
    deleteItem: (state, action) => {
      state.products = state.products.filter(
        (item) => item._id !== action.payload,
      );
    },
    resetCart: (state) => {
      state.products = [];
    },
    syncCartWithServer: (state, action) => {
      const validatedItems = Array.isArray(action.payload) ? action.payload : [];
      const map = new Map(validatedItems.map((v) => [String(v.productId), v]));
      state.products = state.products.map((item) => {
        const match = map.get(String(item._id));
        if (!match || !match.found) return item;
        return {
          ...item,
          price: match.unitPrice,
          regularPrice: match.regularPrice,
          effectiveMoq: match.effectiveMoq || 1,
          moqValid: match.moqValid,
          moqMessage: match.moqMessage || null,
          pricingType: match.pricingType || "retail",
          appliedCustomerGroup: match.appliedCustomerGroup || null,
        };
      });
    },
  },
});

export const {
  setCustomerAuth,
  logoutCustomer,
  addToCart,
  increaseQuantity,
  drecreaseQuantity,
  deleteItem,
  resetCart,
  syncCartWithServer,
} = orebiSlice.actions;
export default orebiSlice.reducer;
