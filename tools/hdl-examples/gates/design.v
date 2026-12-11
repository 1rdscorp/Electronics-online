// Two basic gates side by side
module gates (
  input  wire a,
  input  wire b,
  output wire y_and,
  output wire y_or
);
  assign y_and = a & b;
  assign y_or  = a | b;
endmodule
