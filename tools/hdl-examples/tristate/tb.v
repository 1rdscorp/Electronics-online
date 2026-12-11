// Testbench: none, one, the other, then both drivers on
`timescale 1ns/1ps
module shared_bus_tb;
  reg        en_a = 0, en_b = 0;
  reg  [3:0] a = 4'b0101, b = 4'b0011;
  wire [3:0] data;
  wire       parity;

  shared_bus dut (.en_a(en_a), .en_b(en_b), .a(a), .b(b),
                  .data(data), .parity(parity));

  initial begin
    #10 $display("both off:  data = %b", data);
    en_a = 1;
    #10 $display("A on:      data = %b", data);
    en_a = 0; en_b = 1;
    #10 $display("B on:      data = %b", data);
    en_a = 1;
    #10 $display("both on:   data = %b", data);
    en_a = 0; en_b = 0;
    #10 $finish;
  end
endmodule
