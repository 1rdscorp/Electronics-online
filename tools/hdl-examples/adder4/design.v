// 4-bit ripple-carry adder built from a loop
module adder4 (
  input  wire [3:0] a,
  input  wire [3:0] b,
  input  wire       cin,
  output reg  [3:0] sum,
  output reg        cout
);
  reg c;            // carry between the stages
  integer i;

  always @(*) begin
    c = cin;
    for (i = 0; i < 4; i = i + 1) begin
      sum[i] = a[i] ^ b[i] ^ c;
      c = (a[i] & b[i]) | (c & (a[i] ^ b[i]));
    end
    cout = c;
  end
endmodule
