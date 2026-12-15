import React from "react";
import { ImCross } from "react-icons/im";
import { useDispatch } from "react-redux";
import {
  deleteItem,
  drecreaseQuantity,
  increaseQuantity,
} from "./store/slices/cartSlice";

const ItemCard = ({ item }) => {
  const dispatch = useDispatch();
  return (
    <div className="w-full grid grid-cols-5 mb-4 border py-2">
      <div className="flex col-span-5 md:col-span-2 items-center gap-4 ml-4">
        <ImCross
          onClick={() => dispatch(deleteItem(item._id))}
          className="text-primeColor hover:text-red-500 duration-300 cursor-pointer"
        />
        <img className="w-32 h-32" src={item.image} alt="productImage" />
        <h1 className="font-titleFont font-semibold">{item.name}</h1>
      </div>
      <div className="col-span-5 md:col-span-3 flex items-center justify-between py-4 md:py-0 px-4 md:px-0 gap-6 md:gap-0">
        <div className="flex flex-col w-1/3 justify-center text-sm font-semibold">
          {item.size && <span>Size: {item.size}</span>}
          {item.color && <span>Color: {item.color}</span>}
          {!item.size && !item.color && <span>-</span>}
          {item.effectiveMoq > 1 && (
            <span className="text-xs text-amber-700 font-medium mt-0.5">
              Min Qty (MOQ): {item.effectiveMoq}
            </span>
          )}
          {(item.moqValid === false ||
            (item.effectiveMoq > 1 && item.quantity < item.effectiveMoq)) && (
            <span className="text-xs text-red-600 font-medium mt-0.5">
              {item.moqMessage || `Minimum ${item.effectiveMoq} required`}
            </span>
          )}
        </div>
        <div className="flex flex-col w-1/3 justify-center text-lg font-semibold">
          <span>{item.price} ৳</span>
          {item.regularPrice > item.price && (
            <span className="text-xs text-gray-400 line-through">
              {item.regularPrice} ৳
            </span>
          )}
        </div>
        <div className="w-1/3 flex items-center gap-6 text-lg">
          <span
            onClick={() => dispatch(drecreaseQuantity({ _id: item._id }))}
            className={`w-6 h-6 bg-gray-100 text-2xl flex items-center justify-center duration-300 border-[1px] border-gray-300 ${
              item.quantity <= (item.effectiveMoq || 1)
                ? "opacity-40 cursor-not-allowed"
                : "hover:bg-gray-300 cursor-pointer"
            }`}
          >
            -
          </span>
          <p>{item.quantity}</p>
          <span
            onClick={() => dispatch(increaseQuantity({ _id: item._id }))}
            className="w-6 h-6 bg-gray-100 text-2xl flex items-center justify-center hover:bg-gray-300 cursor-pointer duration-300 border-[1px] border-gray-300 hover:border-gray-300"
          >
            +
          </span>
        </div>
        <div className="w-1/3 flex items-center font-titleFont font-bold text-lg">
          <p>{item.quantity * item.price} ৳</p>
        </div>
      </div>
    </div>
  );
};

export default ItemCard;
