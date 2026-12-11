// D flip-flop with a synchronous reset
module dff (
  input  wire clk,
  input  wire rst,   // active high, acts on a clock edge
  input  wire d,
  output reg  q
);
  always @(posedge clk) begin
    if (rst)
      q <= 1'b0;
    else
      q <= d;
  end
endmodule
