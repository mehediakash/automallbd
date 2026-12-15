import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import axios from "../Components/Axios";
import {
  resetCart,
  syncCartWithServer,
} from "../Components/store/slices/cartSlice";
import ItemCard from "../Components/ItemCard";

const Cart = () => {
  const dispatch = useDispatch();
  const { products, customerToken } = useSelector(
    (state) => state.orebiReducer,
  );
  const [totalAmt, setTotalAmt] = useState("");
  const [moqAllValid, setMoqAllValid] = useState(true);
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    let price = 0;
    products.map((item) => {
      price += item.price * item.quantity;
      return price;
    });
    setTotalAmt(price);
  }, [products]);

  const cartSignature = products
    .map((p) => `${p._id}:${p.quantity}`)
    .join("|");

  useEffect(() => {
    if (products.length === 0) {
      setMoqAllValid(true);
      setValidationError("");
      return;
    }

    const validateWithBackend = async () => {
      try {
        const { data } = await axios.post("/pricing/validate-cart", {
          items: products.map((p) => ({
            productId: p._id,
            quantity: p.quantity,
          })),
        });
        if (data.success) {
          dispatch(syncCartWithServer(data.items));
          setMoqAllValid(Boolean(data.allValid));
          const firstErr = (data.items || []).find((i) => !i.moqValid);
          setValidationError(firstErr?.moqMessage || "");
        }
      } catch (err) {
        console.error("Cart validation failed:", err);
      }
    };

    validateWithBackend();
  }, [cartSignature, customerToken]);

  return (
    <div className="container mx-auto px-4 mt-[100px]">
      {products.length > 0 ? (
        <div className="pb-20">
          <div className="w-full h-20 bg-[#F5F7F7] text-primeColor hidden lgl:grid grid-cols-5 place-content-center px-6 text-lg font-titleFont font-semibold">
            <h2 className="col-span-2">Product</h2>
            <h2>size</h2>
            <h2>Price</h2>
            <h2>Quantity</h2>
            <h2>Sub Total</h2>
          </div>
          <div className="mt-5">
            {products.map((item) => (
              <div key={item._id}>
                <ItemCard item={item} />
              </div>
            ))}
          </div>

          <button
            onClick={() => dispatch(resetCart())}
            className="py-2 px-10 bg-black text-white font-semibold uppercase mb-4 hover:bg-primary duration-300"
          >
            Reset cart
          </button>

          <div className="max-w-7xl gap-4 flex justify-end mt-4">
            <div className="w-96 flex flex-col gap-4">
              <h1 className="text-2xl font-semibold text-right">Cart totals</h1>
              <div>
                <p className="flex items-center justify-between border-[1px] border-gray-400 border-b-0 py-1.5 text-lg px-4 font-medium">
                  Subtotal
                  <span className="font-semibold tracking-wide font-titleFont">
                  {totalAmt} ৳
                  </span>
                </p>
             
                <p className="flex items-center justify-between border-[1px] border-gray-400 py-1.5 text-lg px-4 font-medium">
                  Total
                  <span className="font-bold tracking-wide text-lg font-titleFont">
                  {totalAmt } ৳
                  </span>
                </p>
              </div>
              {!moqAllValid && validationError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded">
                  {validationError}
                </div>
              )}
              <div className="flex justify-end">
                {moqAllValid ? (
                  <Link to="/checkout">
                    <button className="w-52 h-10 bg-primary text-white duration-300">
                      Proceed to Checkout
                    </button>
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="w-52 h-10 bg-gray-400 text-white cursor-not-allowed"
                  >
                    Proceed to Checkout
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4 }}
          className="flex flex-col mdl:flex-row justify-center items-center gap-4 pb-20"
        >
          <div>
            <img
              className="w-80 rounded-lg p-4 mx-auto"
              src={"https://cdn-icons-png.flaticon.com/512/10967/10967145.png"}
              alt="emptyCart"
            />
          </div>
          <div className="max-w-[500px] p-4 py-8 bg-white flex gap-4 flex-col items-center rounded-md shadow-lg">
            <h1 className="font-titleFont text-xl font-bold uppercase">
              Your Cart feels lonely.
            </h1>
            <p className="text-sm text-center px-10 -mt-2">
              Your Shopping cart lives to serve. Give it purpose - fill it with
              books, electronics, videos, etc. and make it happy.
            </p>
            <Link to="/">
              <button className="bg-black rounded-md cursor-pointer hover:bg-black active:bg-gray-900 px-8 py-2 font-titleFont font-semibold text-lg text-gray-200 hover:text-white duration-300">
                Continue Shopping
              </button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;